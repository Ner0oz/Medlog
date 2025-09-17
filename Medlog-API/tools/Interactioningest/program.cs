using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Xml;
using Npgsql;

// ----------------- Config (args → env → default) -----------------
static string? GetOpt(string[] args, string key)
    => args.FirstOrDefault(a => a.StartsWith($"--{key}=", StringComparison.OrdinalIgnoreCase))
         ?.Split('=', 2)[1];

var zipPath = GetOpt(args, "zip")
           ?? Environment.GetEnvironmentVariable("DRUGBANK_ZIP")
           ?? "/home/ner0/Projects/Senior-Project---Medlog/Drugbank-Data/drugbank_all_full_database.xml.zip";

var pgConn  = GetOpt(args, "conn")
           ?? Environment.GetEnvironmentVariable("PG_CONN")
           ?? throw new Exception("Set PG_CONN env var or pass --conn=... (Supabase Postgres connection string).");

var maxSummaryLen = 240;

Console.WriteLine($"ZIP: {zipPath}");
Console.WriteLine($"PG : {(pgConn.Contains("Password=", StringComparison.OrdinalIgnoreCase) ? "<redacted>" : pgConn)}");

// ----------------- Helpers -----------------
static string StripDiacritics(string text)
{
    var norm = text.Normalize(NormalizationForm.FormD);
    var sb = new StringBuilder(capacity: norm.Length);
    foreach (var c in norm)
    {
        var cat = System.Globalization.CharUnicodeInfo.GetUnicodeCategory(c);
        if (cat != System.Globalization.UnicodeCategory.NonSpacingMark)
            sb.Append(c);
    }
    return sb.ToString().Normalize(NormalizationForm.FormC);
}

static string Norm(string s)
{
    s = StripDiacritics(s).ToLowerInvariant();
    s = Regex.Replace(s, @"\s+", " ").Trim();
    s = Regex.Replace(s, @"[^a-z0-9]+", ""); // compact for fast equality lookups
    return s;
}

static int Rank(string sev) => sev switch { "high" => 3, "moderate" => 2, "low" => 1, _ => 0 };
static string MaxSev(string a, string b) => Rank(a) >= Rank(b) ? a : b;

static string ClassifyTokens(string text)
{
    var t = text.ToLowerInvariant();

    // --- HIGH (avoid/contraindicated/serious outcomes) ---
    if (t.Contains("contraindicat") || t.Contains("do not use") || t.Contains("avoid combination") || t.Contains("avoid concomitant") ||
        t.Contains("not recommended together") || t.Contains("life-threatening") || t.Contains("fatal") ||
        t.Contains("major") || t.Contains("severe") || t.Contains("significant and clinically relevant") ||
        // bleeding-specific (very common in anticoagulant interactions)
        (t.Contains("bleeding") && (t.Contains("increase") || t.Contains("risk") || t.Contains("enhance"))) ||
        // serious cardiotoxic
        (t.Contains("qt prolong") && (t.Contains("increase") || t.Contains("risk") || t.Contains("torsade"))) ||
        // strong cns/respiratory depression
        (t.Contains("respiratory depression") || (t.Contains("cns depress") && t.Contains("increase"))))
        return "high";

    // --- MODERATE (monitor/adjust/caution/clinically significant but not absolute) ---
    if (t.Contains("moderate") || t.Contains("monitor") || t.Contains("close monitoring") ||
        t.Contains("dose adjust") || t.Contains("dosage adjust") || t.Contains("adjust dose") ||
        t.Contains("use caution") || t.Contains("exercise caution") ||
        t.Contains("increase") || t.Contains("decrease") || t.Contains("reduce") || t.Contains("elevate") ||
        t.Contains("potentiate") || t.Contains("enhance") || t.Contains("diminish") ||
        t.Contains("hypotension") || t.Contains("sedation") || t.Contains("cns depression") ||
        t.Contains("hyperkalemia") || t.Contains("hepatotoxic") || t.Contains("nephrotoxic") ||
        t.Contains("qt prolong"))
        return "moderate";

    // --- LOW (minor / unlikely clinically significant) ---
    if (t.Contains("minor") || t.Contains("no clinically significant") || t.Contains("unlikely to be clinically significant"))
        return "low";

    return "unknown";
}

static string MapSeverity(string? sevText, string? desc)
{
    // Some datasets put "N/A" in <severity>. So classify both fields and take the max.
    var s1 = string.IsNullOrWhiteSpace(sevText) ? "unknown" : ClassifyTokens(sevText);
    var s2 = string.IsNullOrWhiteSpace(desc)    ? "unknown" : ClassifyTokens(desc);
    return MaxSev(s1, s2);
}

static string Shorten(string? s, int max) => string.IsNullOrEmpty(s) ? "" : (s!.Length > max ? s[..max] + "…" : s);

// Read all TEXT/CDATA inside the current element (even if it has children), then skip it on the outer reader.
static string ReadElementTextAndSkip(XmlReader r)
{
    using var inner = r.ReadSubtree();
    var sb = new StringBuilder();
    while (inner.Read())
        if (inner.NodeType == XmlNodeType.Text || inner.NodeType == XmlNodeType.CDATA)
            sb.Append(inner.Value);
    r.Skip();
    return sb.ToString().Trim();
}

// ----------------- In-memory stores -----------------
var idToName = new Dictionary<string, string>(capacity: 300_000, StringComparer.Ordinal); // primaryId -> canonical name
var nameRows = new HashSet<(string id, string norm)>();                                    // primaryId + normalized synonym
var interactionsRaw = new Dictionary<(string a, string b), (string sev, string? summary)>(capacity: 2_000_000); // may include alias ids
var aliasToPrimary = new Dictionary<string, string>(StringComparer.Ordinal);               // ANY id -> primary id

// ----------------- Local functions -----------------
void ProcessDrug(XmlReader sub)
{
    sub.Read(); // now at <drug>
    if (!(sub.NodeType == XmlNodeType.Element && sub.LocalName == "drug"))
        return;
    int baseDepth = sub.Depth;

    string? primaryId = null;
    string? canon = null;
    var allIds = new List<string>(4);     // all <drugbank-id> values for this drug
    var syns = new List<string>(16);
    var ix = new List<(string partnerId, string? desc, string? sev)>(capacity: 64);

    while (sub.Read())
    {
        if (sub.NodeType != XmlNodeType.Element) continue;
        var ln = sub.LocalName;

        // Only immediate children for ids & canonical name
        if (ln == "drugbank-id" && sub.Depth == baseDepth + 1)
        {
            bool isPrimary = string.Equals(sub.GetAttribute("primary"), "true", StringComparison.OrdinalIgnoreCase);
            var idTxt = ReadElementTextAndSkip(sub);
            if (!string.IsNullOrWhiteSpace(idTxt))
            {
                allIds.Add(idTxt);
                if (primaryId is null || isPrimary) primaryId = idTxt;
            }
            continue;
        }
        if (ln == "name" && canon is null && sub.Depth == baseDepth + 1)
        {
            canon = ReadElementTextAndSkip(sub);
            continue;
        }

        // Synonyms/brands anywhere
        if (ln == "synonym")
        {
            var s = ReadElementTextAndSkip(sub);
            if (!string.IsNullOrWhiteSpace(s)) syns.Add(s);
            continue;
        }
        if (ln == "international-brand")
        {
            var b = ReadElementTextAndSkip(sub);
            if (!string.IsNullOrWhiteSpace(b)) syns.Add(b);
            continue;
        }

        // Interactions anywhere
        if (ln == "drug-interaction")
        {
            using var ixSub = sub.ReadSubtree();
            ixSub.Read(); // at <drug-interaction>
            string? pid = null; string? desc = null; string? sev = null;
            while (ixSub.Read())
            {
                if (ixSub.NodeType != XmlNodeType.Element) continue;
                var iln = ixSub.LocalName;
                if (iln == "drugbank-id")  pid = ReadElementTextAndSkip(ixSub);
                else if (iln == "description") desc = ReadElementTextAndSkip(ixSub);
                else if (iln == "severity")    sev  = ReadElementTextAndSkip(ixSub);
                else ixSub.Skip();
            }
            sub.Skip(); // advance outer reader past <drug-interaction>
            if (!string.IsNullOrWhiteSpace(pid)) ix.Add((pid!, desc, sev));
            continue;
        }

        sub.Skip();
    }

    if (primaryId is null) return;

    // Map all IDs (aliases) -> primary
    foreach (var id in allIds.Distinct(StringComparer.Ordinal))
        aliasToPrimary[id] = primaryId;
    // Ensure primary maps to itself too
    aliasToPrimary[primaryId] = primaryId;

    // canonical name
    canon ??= primaryId;
    idToName[primaryId] = canon;

    // names (include canonical)
    syns.Add(canon);
    foreach (var s in syns)
    {
        var n = Norm(s);
        if (n.Length == 0) continue;
        nameRows.Add((primaryId, n));
    }

    // store interactions using raw ids for now (we'll canonicalize after full parse)
    foreach (var (pidRaw, desc, sevText) in ix)
    {
        // keep as raw; canonicalize later
        var a = string.CompareOrdinal(primaryId, pidRaw) < 0 ? primaryId : pidRaw;
        var b = a == primaryId ? pidRaw : primaryId;
        var sev = MapSeverity(sevText, desc);
        var key = (a, b);

        if (interactionsRaw.TryGetValue(key, out var cur))
        {
            if (Rank(sev) > Rank(cur.sev))
                interactionsRaw[key] = (sev, Shorten(desc, maxSummaryLen));
        }
        else
        {
            interactionsRaw[key] = (sev, Shorten(desc, maxSummaryLen));
        }
    }
}

static async Task EnsureTablesAsync(NpgsqlConnection conn)
{
    var sql = """
    create extension if not exists pg_trgm;
    create table if not exists public.drugs (drugbank_id text primary key, name text not null);
    create table if not exists public.drug_names (
      drugbank_id text not null references public.drugs(drugbank_id) on delete cascade,
      name_norm   text not null,
      unique (drugbank_id, name_norm)
    );
    create index if not exists drug_names_name_norm_idx on public.drug_names (name_norm);
    create index if not exists drug_names_norm_trgm on public.drug_names using gin (name_norm gin_trgm_ops);
    do $$ begin
      if not exists (select 1 from pg_type where typname = 'interaction_severity') then
        create type interaction_severity as enum ('high','moderate','low','unknown');
      end if;
    end $$;
    create table if not exists public.interactions (
      a_id     text not null references public.drugs(drugbank_id) on delete cascade,
      b_id     text not null references public.drugs(drugbank_id) on delete cascade,
      severity interaction_severity not null default 'unknown',
      summary  text,
      mechanism text,
      primary key (a_id, b_id),
      check (a_id < b_id)
    );
    """;
    await using var cmd = new NpgsqlCommand(sql, conn);
    await cmd.ExecuteNonQueryAsync();
}

// ----------------- Open zip & stream parse -----------------
if (!File.Exists(zipPath))
    throw new FileNotFoundException("ZIP not found", zipPath);

Console.WriteLine("Opening ZIP…");
using var zip = ZipFile.OpenRead(zipPath);
var entry = zip.Entries
    .OrderByDescending(e => e.Length)
    .FirstOrDefault(e => e.FullName.EndsWith(".xml", StringComparison.OrdinalIgnoreCase))
    ?? throw new FileNotFoundException("No .xml entry found inside ZIP.");

using var stream = entry.Open();
var settings = new XmlReaderSettings { IgnoreWhitespace = true, IgnoreComments = true, DtdProcessing = DtdProcessing.Ignore };
using var reader = XmlReader.Create(stream, settings);

var sw = Stopwatch.StartNew();
int drugCount = 0;
Console.WriteLine("Streaming DrugBank XML…");

while (reader.Read())
{
    if (reader.NodeType == XmlNodeType.Element && reader.LocalName == "drug")
    {
        using var sub = reader.ReadSubtree();
        ProcessDrug(sub);
        drugCount++;
        if (drugCount % 1000 == 0)
            Console.WriteLine($"  parsed drugs: {drugCount:N0} (names {nameRows.Count:N0}, raw pairs {interactionsRaw.Count:N0})");
    }
}

sw.Stop();
Console.WriteLine($"Parsing done in {sw.Elapsed}. Drugs={drugCount:N0}, Names={nameRows.Count:N0}, RawPairs={interactionsRaw.Count:N0}");

// ----------------- Canonicalize pairs to primary IDs -----------------
Console.WriteLine("Canonicalizing interaction pairs…");
var interactions = new Dictionary<(string a, string b), (string sev, string? summary)>(interactionsRaw.Count);

foreach (var (key, val) in interactionsRaw)
{
    var aCanon = aliasToPrimary.TryGetValue(key.a, out var aP) ? aP : key.a;
    var bCanon = aliasToPrimary.TryGetValue(key.b, out var bP) ? bP : key.b;
    if (aCanon == bCanon) continue;

    var a = string.CompareOrdinal(aCanon, bCanon) < 0 ? aCanon : bCanon;
    var b = a == aCanon ? bCanon : aCanon;

    if (interactions.TryGetValue((a,b), out var cur))
    {
        if (Rank(val.sev) > Rank(cur.sev))
            interactions[(a,b)] = (val.sev, val.summary);
    }
    else
    {
        interactions[(a,b)] = val;
    }
}

// Safety: ensure every ID referenced in pairs exists in drugs (in case a partner ID appeared only as alias)
foreach (var (a,b) in interactions.Keys.ToList())
{
    if (!idToName.ContainsKey(a)) idToName[a] = a;
    if (!idToName.ContainsKey(b)) idToName[b] = b;
}

Console.WriteLine($"Canonical pairs: {interactions.Count:N0}");

// ----------------- Import to Postgres (binary COPY) -----------------
Console.WriteLine("Connecting to Postgres…");
await using var ds = NpgsqlDataSource.Create(pgConn);
await using var conn = await ds.OpenConnectionAsync();

// ensure tables exist
await EnsureTablesAsync(conn);

// clean refresh
Console.WriteLine("Truncating target tables…");
await using (var cmd = new NpgsqlCommand("truncate table public.drug_names, public.interactions, public.drugs;", conn))
    await cmd.ExecuteNonQueryAsync();

Console.WriteLine("Importing DRUGS…");
await using (var imp = conn.BeginBinaryImport("copy public.drugs (drugbank_id,name) from stdin (format binary)"))
{
    foreach (var kv in idToName)
    {
        imp.StartRow();
        imp.Write(kv.Key, NpgsqlTypes.NpgsqlDbType.Text);
        imp.Write(kv.Value, NpgsqlTypes.NpgsqlDbType.Text);
    }
    await imp.CompleteAsync();
}

Console.WriteLine("Importing DRUG_NAMES…");
await using (var imp = conn.BeginBinaryImport("copy public.drug_names (drugbank_id,name_norm) from stdin (format binary)"))
{
    foreach (var (id, norm) in nameRows)
    {
        imp.StartRow();
        imp.Write(id, NpgsqlTypes.NpgsqlDbType.Text);
        imp.Write(norm, NpgsqlTypes.NpgsqlDbType.Text);
    }
    await imp.CompleteAsync();
}

Console.WriteLine("Importing INTERACTIONS…");
int edgeCount = 0;
await using (var imp = conn.BeginBinaryImport("copy public.interactions (a_id,b_id,severity,summary) from stdin (format binary)"))
{
    foreach (var (key, val) in interactions)
    {
        imp.StartRow();
        imp.Write(key.a, NpgsqlTypes.NpgsqlDbType.Text);
        imp.Write(key.b, NpgsqlTypes.NpgsqlDbType.Text);
        imp.Write(val.sev, NpgsqlTypes.NpgsqlDbType.Text);
        imp.Write(val.summary ?? "", NpgsqlTypes.NpgsqlDbType.Text);
        edgeCount++;
    }
    await imp.CompleteAsync();
}

Console.WriteLine($"Import complete. Rows: drugs={idToName.Count:N0}, names={nameRows.Count:N0}, interactions={edgeCount:N0}");
