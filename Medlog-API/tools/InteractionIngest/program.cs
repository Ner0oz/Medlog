// tools/InteractionIngest/program.cs
using System;
using System.Diagnostics;
using System.IO;
using System.IO.Compression;
using System.Linq;
using System.Text;
using System.Text.RegularExpressions;
using System.Xml;
using System.Collections.Generic;
using Npgsql;

static string? GetOpt(string[] args, string key)
    => args.FirstOrDefault(a => a.StartsWith($"--{key}=", StringComparison.OrdinalIgnoreCase))
         ?.Split('=', 2)[1];

// ----------------- Config (args → env → default) -----------------
var zipPath = GetOpt(args, "zip")
           ?? Environment.GetEnvironmentVariable("DRUGBANK_ZIP")
           ?? "/absolute/path/to/Drugbank-Data/drugbank_all_full_database.xml.zip";

var pgConn  = GetOpt(args, "conn")
           ?? Environment.GetEnvironmentVariable("PG_CONN")
           ?? throw new Exception("Set PG_CONN env var or pass --conn=... (Supabase Postgres connection string).");

// Optional: a debug pair to assert survives canonicalization (Sildenafil ↔ Nitroglycerin)
var dbgA = GetOpt(args, "dbgA") ?? "DB00203";
var dbgB = GetOpt(args, "dbgB") ?? "DB00727";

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
    s = Regex.Replace(s, @"[^a-z0-9]+", ""); // compact for equality lookups
    return s;
}

static int Rank(string sev) => sev switch { "high" => 3, "moderate" => 2, "low" => 1, _ => 0 };
static string MaxSev(string a, string b) => Rank(a) >= Rank(b) ? a : b;

static string ClassifyTokens(string text)
{
    var t = text.ToLowerInvariant();

    // HIGH — strong red flags / contraindications / serious outcomes
    if (t.Contains("contraindicat") || t.Contains("do not use") || t.Contains("avoid combination") || t.Contains("avoid concomitant") ||
        t.Contains("not recommended together") || t.Contains("life-threatening") || t.Contains("fatal") ||
        t.Contains("major") || t.Contains("severe") || t.Contains("significant and clinically relevant") ||
        (t.Contains("bleeding") && (t.Contains("increase") || t.Contains("risk") || t.Contains("enhance"))) ||
        (t.Contains("qt prolong") && (t.Contains("increase") || t.Contains("risk") || t.Contains("torsade"))) ||
        t.Contains("respiratory depression") || (t.Contains("cns depress") && t.Contains("increase")))
        return "high";

    // MODERATE — monitor/adjust/caution patterns
    if (t.Contains("moderate") || t.Contains("monitor") || t.Contains("close monitoring") ||
        t.Contains("dose adjust") || t.Contains("dosage adjust") || t.Contains("adjust dose") ||
        t.Contains("use caution") || t.Contains("exercise caution") ||
        t.Contains("increase") || t.Contains("decrease") || t.Contains("reduce") || t.Contains("elevate") ||
        t.Contains("potentiate") || t.Contains("enhance") || t.Contains("diminish") ||
        t.Contains("hypotension") || t.Contains("sedation") || t.Contains("cns depression") ||
        t.Contains("hyperkalemia") || t.Contains("hepatotoxic") || t.Contains("nephrotoxic") ||
        t.Contains("qt prolong"))
        return "moderate";

    // LOW — explicitly minor
    if (t.Contains("minor") || t.Contains("no clinically significant") || t.Contains("unlikely to be clinically significant"))
        return "low";

    return "unknown";
}

static string MapSeverity(string? sevText, string? desc)
{
    var s1 = string.IsNullOrWhiteSpace(sevText) ? "unknown" : ClassifyTokens(sevText);
    var s2 = string.IsNullOrWhiteSpace(desc)    ? "unknown" : ClassifyTokens(desc);
    return MaxSev(s1, s2);
}

static string Shorten(string? s, int max) => string.IsNullOrEmpty(s) ? "" : (s!.Length > max ? s[..max] + "…" : s);

// Read all TEXT/CDATA inside the current element (even with children), then skip it on the outer reader.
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
var idToName       = new Dictionary<string, string>(capacity: 300_000, StringComparer.Ordinal); // primaryId -> canonical
var aliasToPrimary = new Dictionary<string, string>(StringComparer.Ordinal);                    // anyId -> primaryId
var nameRows       = new HashSet<(string id, string norm)>();
var interactionsRaw = new Dictionary<(string a, string b), (string sev, string? summary)>(capacity: 2_000_000);

// ----------------- Per-drug processing -----------------
void ProcessDrug(XmlReader sub)
{
    sub.Read(); // position at <drug>
    if (!(sub.NodeType == XmlNodeType.Element && sub.LocalName == "drug"))
        return;
    int baseDepth = sub.Depth;

    string? primaryId = null;
    string? canon = null;
    var allIds = new List<string>(8); // include primary + salts + any aliases we capture
    var syns = new List<string>(16);
    var ix = new List<(string partnerId, string? desc, string? sev)>(capacity: 64);

    while (sub.Read())
    {
        if (sub.NodeType != XmlNodeType.Element) continue;
        var ln = sub.LocalName;

        // Primary IDs (immediate child of <drug>)
        if (ln == "drugbank-id" && sub.Depth == baseDepth + 1)
        {
            bool isPrimary = string.Equals(sub.GetAttribute("primary"), "true", StringComparison.OrdinalIgnoreCase);
            var idTxt = ReadElementTextAndSkip(sub);
            if (!string.IsNullOrWhiteSpace(idTxt))
            {
                allIds.Add(idTxt);
                if (primaryId is null || isPrimary) primaryId = idTxt.Trim();
            }
            continue;
        }

        // Canonical name (immediate child)
        if (ln == "name" && canon is null && sub.Depth == baseDepth + 1)
        {
            canon = ReadElementTextAndSkip(sub);
            continue;
        }

        // Synonyms / brands (any depth)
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

        // SALTS: capture salt IDs and alias them to the current drug's primary
        if (ln == "salts")
        {
            using var saltsSub = sub.ReadSubtree();
            while (saltsSub.Read())
            {
                if (saltsSub.NodeType != XmlNodeType.Element) continue;
                if (saltsSub.LocalName == "drugbank-id")
                {
                    var sid = ReadElementTextAndSkip(saltsSub);
                    if (!string.IsNullOrWhiteSpace(sid))
                        allIds.Add(sid.Trim());
                    continue;
                }
            }
            sub.Skip(); // advance past </salts>
            continue;
        }

        // DRUG INTERACTION blocks
        if (ln == "drug-interaction")
        {
            using var ixSub = sub.ReadSubtree();
            ixSub.Read(); // position at <drug-interaction>

            var partnerIds = new List<string>(2);
            string? desc = null;
            string? sev  = null;

            while (ixSub.Read())
            {
                if (ixSub.NodeType != XmlNodeType.Element) continue;
                var iln = ixSub.LocalName;

                if (iln == "drugbank-id")
                {
                    var cand = ReadElementTextAndSkip(ixSub);
                    if (!string.IsNullOrWhiteSpace(cand))
                        partnerIds.Add(cand.Trim());
                    continue;
                }
                else if (iln == "description")
                {
                    desc = ReadElementTextAndSkip(ixSub);
                    continue;
                }
                else if (iln == "severity")
                {
                    sev = ReadElementTextAndSkip(ixSub); // may be absent; we classify from desc as well
                    continue;
                }

                ixSub.Skip();
            }

            // advance outer reader past </drug-interaction>
            sub.Skip();

            // Add an interaction for each NON-self id: skip ANY id that belongs to this drug (primary or alias/salt)
            foreach (var pidCandidate in partnerIds)
            {
                if (string.IsNullOrWhiteSpace(pidCandidate)) continue;
                if (allIds.Contains(pidCandidate)) continue; // skip any self ID (primary or salt/alias)
                ix.Add((pidCandidate, desc, sev));
            }

            continue;
        }

        // Do NOT have a generic sub.Skip() here; let the reader enter wrappers like <drug-interactions>
        // If you want, explicitly allow the wrapper:
        if (ln == "drug-interactions") { continue; }
    }

    if (primaryId is null) return;

    // Alias mapping for this drug (primary + salts/aliases -> primary)
    foreach (var id in allIds.Distinct(StringComparer.Ordinal))
        aliasToPrimary[id] = primaryId;
    aliasToPrimary[primaryId] = primaryId; // self

    // names
    canon ??= primaryId;
    idToName[primaryId] = canon;
    syns.Add(canon);
    foreach (var s in syns)
    {
        var n = Norm(s);
        if (n.Length == 0) continue;
        nameRows.Add((primaryId, n));
    }

    // DEBUG: print a few partners seen for the two drugs of interest
    if (primaryId == dbgA || primaryId == dbgB)
    {
        Console.WriteLine($"DEBUG partners found in XML for {primaryId} (count={ix.Count}):");
        foreach (var (pidX, _, _) in ix.Take(15))
            Console.WriteLine($"  -> {pidX}");
    }

    // interactions (keep raw ids for now; canonicalize later)
    foreach (var (pidRaw, desc, sevText) in ix)
    {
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

// Optional debug: counts touching the debug IDs
var rawTouchA = interactionsRaw.Keys.Count(k => k.a == dbgA || k.b == dbgA);
var rawTouchB = interactionsRaw.Keys.Count(k => k.a == dbgB || k.b == dbgB);
Console.WriteLine($"DEBUG raw touch counts: {dbgA}={rawTouchA}, {dbgB}={rawTouchB}");
bool rawHasDbg = interactionsRaw.ContainsKey((dbgA, dbgB)) || interactionsRaw.ContainsKey((dbgB, dbgA));
Console.WriteLine($"DEBUG raw contains {dbgA}↔{dbgB}? {rawHasDbg}");

// ----------------- Canonicalize to primary IDs (tolerant) -----------------
Console.WriteLine("Canonicalizing interaction pairs…");
string Canon(string id) => aliasToPrimary.TryGetValue(id, out var prim) ? prim : id;

int totalRaw = interactionsRaw.Count;
int dropSame = 0;
int mergedStronger = 0;
int keptPairs = 0;

var interactions = new Dictionary<(string a, string b), (string sev, string? summary)>(capacity: totalRaw);

foreach (var (key, val) in interactionsRaw)
{
    var aPrim = Canon(key.a);
    var bPrim = Canon(key.b);
    if (aPrim == bPrim) { dropSame++; continue; }

    var a = string.CompareOrdinal(aPrim, bPrim) < 0 ? aPrim : bPrim;
    var b = a == aPrim ? bPrim : aPrim;

    if (interactions.TryGetValue((a, b), out var cur))
    {
        if (Rank(val.sev) > Rank(cur.sev))
        {
            interactions[(a, b)] = (val.sev, val.summary);
            mergedStronger++;
        }
    }
    else
    {
        interactions[(a, b)] = val;
        keptPairs++;
    }
}

Console.WriteLine(
    $"Canonical pairs: unique={interactions.Count:N0}, keptNew={keptPairs:N0}, " +
    $"mergedStronger={mergedStronger:N0}, dropSame={dropSame:N0}, fromRaw={totalRaw:N0}");

// Optional debug: ensure the pair still exists after canonicalization
var ca = string.CompareOrdinal(dbgA, dbgB) < 0 ? dbgA : dbgB;
var cb = ca == dbgA ? dbgB : dbgA;
var canTouchA = interactions.Keys.Count(k => k.a == dbgA || k.b == dbgA);
var canTouchB = interactions.Keys.Count(k => k.a == dbgB || k.b == dbgB);
Console.WriteLine($"DEBUG canonical touch counts: {dbgA}={canTouchA}, {dbgB}={canTouchB}");
Console.WriteLine($"DEBUG canonical first partners for {dbgA}: {string.Join(", ", interactions.Keys.Where(k => k.a == dbgA || k.b == dbgA).Select(k => k.a == dbgA ? k.b : k.a).Take(10))}");
Console.WriteLine($"DEBUG canonical first partners for {dbgB}: {string.Join(", ", interactions.Keys.Where(k => k.a == dbgB || k.b == dbgB).Select(k => k.a == dbgB ? k.b : k.a).Take(10))}");
Console.WriteLine($"DEBUG canonical contains {dbgA}↔{dbgB}? {interactions.ContainsKey((ca, cb))}");

// --- SAFETY FILL: ensure every referenced ID in interactions exists in idToName (drugs) ---
int added = 0;
foreach (var (a, b) in interactions.Keys)
{
    if (!idToName.ContainsKey(a)) { idToName[a] = a; added++; }
    if (!idToName.ContainsKey(b)) { idToName[b] = b; added++; }
}
Console.WriteLine($"Safety fill: added {added} missing drug IDs so FKs won't fail.");


// ----------------- DB: ensure tables/types/indexes -----------------
Console.WriteLine("Connecting to Postgres…");
await using var ds = NpgsqlDataSource.Create(pgConn);
await using var conn = await ds.OpenConnectionAsync();

try
{
    await using var tune = new NpgsqlCommand(@"
        set statement_timeout = 0;
        set lock_timeout = 0;
        set idle_in_transaction_session_timeout = 0;
        set synchronous_commit = off;
    ", conn);
    await tune.ExecuteNonQueryAsync();
}
catch { /* some hosts disallow SET; safe to ignore */ }

await EnsureTablesAsync(conn);

// clean refresh (truncate in FK-friendly order)
Console.WriteLine("Truncating target tables…");
await using (var tcmd = new NpgsqlCommand(@"
    TRUNCATE TABLE public.interactions, public.drug_names, public.drugs;
", conn))
{
    await tcmd.ExecuteNonQueryAsync();
}

// ----------------- Import DRUGS -----------------
Console.WriteLine("Importing DRUGS…");
await using (var impDrugs = conn.BeginBinaryImport("copy public.drugs (drugbank_id,name) from stdin (format binary)"))
{
    foreach (var kv in idToName)
    {
        impDrugs.StartRow();
        impDrugs.Write(kv.Key, NpgsqlTypes.NpgsqlDbType.Text);
        impDrugs.Write(kv.Value, NpgsqlTypes.NpgsqlDbType.Text);
    }
    await impDrugs.CompleteAsync();
}

// ----------------- Import DRUG_NAMES -----------------
Console.WriteLine("Importing DRUG_NAMES…");
await using (var impNames = conn.BeginBinaryImport("copy public.drug_names (drugbank_id,name_norm) from stdin (format binary)"))
{
    foreach (var (id, norm) in nameRows)
    {
        impNames.StartRow();
        impNames.Write(id, NpgsqlTypes.NpgsqlDbType.Text);
        impNames.Write(norm, NpgsqlTypes.NpgsqlDbType.Text);
    }
    await impNames.CompleteAsync();
}

// ----------------- Import INTERACTIONS (chunked) -----------------
Console.WriteLine("Importing INTERACTIONS…");
const int CHUNK = 100_000;
int edgeCount = 0;
int inChunk = 0;

await using var firstImp = conn.BeginBinaryImport(
    "copy public.interactions (a_id,b_id,severity,summary) from stdin (format binary)");
var curImp = firstImp;

foreach (var (key, val) in interactions)
{
    curImp.StartRow();
    curImp.Write(key.a, NpgsqlTypes.NpgsqlDbType.Text);
    curImp.Write(key.b, NpgsqlTypes.NpgsqlDbType.Text);
    curImp.Write(val.sev, NpgsqlTypes.NpgsqlDbType.Text);
    curImp.Write(val.summary ?? "", NpgsqlTypes.NpgsqlDbType.Text);

    edgeCount++;
    inChunk++;

    if (inChunk >= CHUNK)
    {
        await curImp.CompleteAsync();
        await curImp.DisposeAsync();

        var newImp = conn.BeginBinaryImport(
            "copy public.interactions (a_id,b_id,severity,summary) from stdin (format binary)");
        curImp = newImp;
        inChunk = 0;

        if (edgeCount % (CHUNK * 5) == 0)
            Console.WriteLine($"  wrote {edgeCount:N0} rows…");
    }
}

await curImp.CompleteAsync();
await curImp.DisposeAsync();

Console.WriteLine($"Import complete. Rows: drugs={idToName.Count:N0}, names={nameRows.Count:N0}, interactions={edgeCount:N0}");

// ----------------- Helpers -----------------
static async Task EnsureTablesAsync(NpgsqlConnection conn)
{
    var sql = """
    create extension if not exists pg_trgm;

    create table if not exists public.drugs (
      drugbank_id text primary key,
      name        text not null
    );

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

    create index if not exists ix_interactions_a on public.interactions(a_id);
    create index if not exists ix_interactions_b on public.interactions(b_id);
    """;

    await using var cmd = new NpgsqlCommand(sql, conn);
    await cmd.ExecuteNonQueryAsync();
}
