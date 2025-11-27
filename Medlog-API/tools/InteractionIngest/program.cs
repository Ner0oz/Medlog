// tools/InteractionIngest/program.cs (NO SDF / NO drug_keys)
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

// ----------------- Config -----------------
var zipPath = GetOpt(args, "zip")
           ?? Environment.GetEnvironmentVariable("DRUGBANK_ZIP")
           ?? "/home/ner0/Projects/Senior-Project---Medlog/Drugbank-Data/drugbank_all_full_database.xml.zip";

var pgConn  = GetOpt(args, "conn")
           ?? Environment.GetEnvironmentVariable("PG_CONN")
           ?? throw new Exception("Set PG_CONN env var or pass --conn=...");

var vocabZip = GetOpt(args, "vocab")
           ?? Environment.GetEnvironmentVariable("DRUGBANK_VOCAB_ZIP")
           ?? "/home/ner0/Projects/Senior-Project---Medlog/Drugbank-Data/drugbank_all_drugbank_vocabulary.csv.zip";

const bool USE_XML_SYNONYMS = false; // keep false to avoid junk names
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
        if (cat != System.Globalization.UnicodeCategory.NonSpacingMark) sb.Append(c);
    }
    return sb.ToString().Normalize(NormalizationForm.FormC);
}

static string NormHeader(string s)
{
    s = s?.Trim() ?? "";
    s = s.ToLowerInvariant();
    s = Regex.Replace(s, @"\s+", " ");
    s = s.Replace("_", " ").Replace("-", " ");
    s = Regex.Replace(s, @"[^a-z0-9 ]+", "");
    return Regex.Replace(s, @"\s+", " ").Trim();
}

static bool LooksLikeCode(string s)
    => Regex.IsMatch(s ?? "", @"^(db\d{3,}|[0-9\-_./]+)$", RegexOptions.IgnoreCase);
static bool LooksLikeCompany(string s)
{
    if (string.IsNullOrWhiteSpace(s)) return false;
    return Regex.IsMatch(s, @"(?i)\b(inc|ltd|llc|group|company|co\.|corp|pharma|laboratories|lab|labs|ag|gmbh)\b");
}
static bool LooksLikeKit(string s)
{
    if (string.IsNullOrWhiteSpace(s)) return false;
    var t = s.ToLowerInvariant();
    return t.Contains("kit") || t.Contains("first aid") || Regex.IsMatch(t, @"\b(ml|mg|tablet|tabs|caps|pack|box)\b");
}
static bool LooksLikeGeneOrTransporter(string s)
{
    if (string.IsNullOrWhiteSpace(s)) return false;
    var t = s.Trim();
    return Regex.IsMatch(t, @"^(CYP\d+[A-Z]?\d*|UGT\d+[A-Z]?\d*|ABC[ABCG]\d+|SLCO\d+|SLC\d+)$", RegexOptions.IgnoreCase);
}
static bool LooksLikeBioTerm(string s)
{
    if (string.IsNullOrWhiteSpace(s)) return false;
    var t = s.ToLowerInvariant();
    return Regex.IsMatch(t, @"\b(receptor|protein|antigen|peptide|monoclonal|antibody|fragment|clone|subunit)\b");
}
static bool LooksLikeShortAllCaps(string s)
{
    if (string.IsNullOrWhiteSpace(s)) return false;
    var t = s.Trim();
    return t.Length <= 6 && t.ToUpperInvariant() == t && t.Any(char.IsLetter);
}
static bool HasLetter(string s) => !string.IsNullOrWhiteSpace(s) && s.Any(char.IsLetter);
static bool LooksLikeInChIKey(string s)
{
    if (string.IsNullOrWhiteSpace(s)) return false;
    return Regex.IsMatch(s.Trim(), @"^[A-Z]{14}-[A-Z]{10}-[A-Z]$");
}

static bool IsGoodSynonym(string s)
{
    if (!HasLetter(s)) return false;
    if (LooksLikeCode(s)) return false;
    if (LooksLikeCompany(s)) return false;
    if (LooksLikeKit(s)) return false;
    if (LooksLikeGeneOrTransporter(s)) return false;
    if (LooksLikeBioTerm(s)) return false;
    if (LooksLikeShortAllCaps(s)) return false;
    if (LooksLikeInChIKey(s)) return false;
    return true;
}

static string PickNiceCanonical(IEnumerable<string> syns)
{
    var cands = syns.Where(IsGoodSynonym).Select(x => x.Trim())
                    .Distinct(StringComparer.Ordinal).ToList();
    static int WordCount(string s) => s.Split(' ', StringSplitOptions.RemoveEmptyEntries).Length;
    return cands.OrderByDescending(WordCount)
                .ThenByDescending(s => s.Length)
                .ThenBy(s => s.ToLowerInvariant())
                .FirstOrDefault() ?? "";
}

static string Norm(string s)
{
    s = StripDiacritics(s).ToLowerInvariant();
    s = Regex.Replace(s, @"\s+", " ").Trim();
    return Regex.Replace(s, @"[^a-z0-9]+", "");
}

static int Rank(string sev) => sev switch
{
    "high"      => 3,
    "moderate"  => 2,
    "low"       => 1,
    _           => 0
};

// Normalize the value that comes from <severity> exactly (no heuristics)
static string FromSeverityTag(string? s)
{
    if (string.IsNullOrWhiteSpace(s)) return "";
    var t = s.Trim().ToLowerInvariant();

    // Common DrugBank variants
    if (t is "major" or "high" or "contraindicated" or "severe" or "serious")
        return "high";
    if (t is "moderate" or "medium")
        return "moderate";
    if (t is "minor" or "low")
        return "low";

    // DrugBank sometimes leaves blank or uses "N/A"
    if (t is "n/a" or "na" or "none" or "unknown")
        return "";

    return "";
}

static string ClassifyTokens(string text)
{
    var t = text.ToLowerInvariant();

    // low
    if (t.Contains("minor") ||
        t.Contains("no clinically significant") ||
        t.Contains("unlikely to be clinically significant"))
        return "low";

    // moderate
    if (t.Contains("moderate") || t.Contains("monitor") || t.Contains("close monitoring") ||
        t.Contains("dose adjust") || t.Contains("dosage adjust") || t.Contains("adjust dose") ||
        t.Contains("use caution") || t.Contains("exercise caution") ||
        t.Contains("increase") || t.Contains("decrease") || t.Contains("reduce") || t.Contains("elevate") ||
        t.Contains("potentiate") || t.Contains("enhance") || t.Contains("diminish") ||
        t.Contains("hypotension") || t.Contains("sedation") || t.Contains("cns depression") ||
        t.Contains("hyperkalemia") || t.Contains("hepatotoxic") || t.Contains("nephrotoxic") ||
        t.Contains("qt prolong") || t.Contains("qt prolongation"))
        return "moderate";

    // high
    if (t.Contains("major") || t.Contains("severe") || t.Contains("serious") ||
        t.Contains("contraindicat") || t.Contains("do not use") ||
        t.Contains("avoid combination") || t.Contains("avoid concomitant") ||
        t.Contains("not recommended together") || t.Contains("life-threatening") || t.Contains("fatal") ||
        t.Contains("torsade") || t.Contains("respiratory depression"))
        return "high";

    return "unknown";
}

static string MapSeverity(string? sevText, string? desc)
{
    // 1) exact tag mapping first
    var direct = FromSeverityTag(sevText);
    if (!string.IsNullOrEmpty(direct)) return direct;

    // 2) then heuristics on the free-text description
    if (!string.IsNullOrWhiteSpace(desc))
    {
        var byText = ClassifyTokens(desc);
        if (byText != "unknown") return byText;
    }

    return "unknown";
}

static string Shorten(string? s, int max) => string.IsNullOrEmpty(s) ? "" : (s!.Length > max ? s[..max] + "…" : s);

// Read all TEXT/CDATA inside the current element, then skip it on the outer reader.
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
var idToName        = new Dictionary<string, string>(300_000, StringComparer.Ordinal); // primaryId -> canonical
var aliasToPrimary  = new Dictionary<string, string>(StringComparer.Ordinal);          // anyId -> primaryId
var nameRows        = new HashSet<(string id, string norm)>();
var interactionsRaw = new Dictionary<(string a, string b), (string sev, string? summary)>(2_000_000);

// From CSV (authoritative)
var canonCsv = new Dictionary<string,string>(StringComparer.Ordinal);  // DBID -> canonical
var synsCsv  = new Dictionary<string,List<string>>(StringComparer.Ordinal); // DBID -> synonyms
var typeCsv  = new Dictionary<string,string>(StringComparer.Ordinal);  // DBID -> type/category

// ----------------- CSV loader -----------------
static List<string> SplitCsvLine(string line)
{
    var res = new List<string>();
    var sb = new StringBuilder();
    var inQ = false;
    for (int i = 0; i < line.Length; i++)
    {
        char c = line[i];
        if (c == '"')
        {
            if (inQ && i+1 < line.Length && line[i+1] == '"') { sb.Append('"'); i++; }
            else inQ = !inQ;
        }
        else if (c == ',' && !inQ) { res.Add(sb.ToString()); sb.Clear(); }
        else sb.Append(c);
    }
    res.Add(sb.ToString());
    return res;
}
static IEnumerable<string> SplitSynonyms(string s)
{
    if (string.IsNullOrWhiteSpace(s)) yield break;
    foreach (var part in s.Split(new[] { ';', '|' }, StringSplitOptions.RemoveEmptyEntries))
    {
        var t = part.Trim();
        if (t.Length > 0) yield return t;
    }
}
static bool LooksLikeDrugType(string t)
{
    if (string.IsNullOrWhiteSpace(t)) return true;
    t = t.ToLowerInvariant();
    if (t.Contains("small molecule")) return true;
    if (t.Contains("biotech")) return true;
    if (t.Contains("nutraceutical")) return true;
    // obvious non-drug buckets
    if (t.Contains("protein") || t.Contains("enzyme") || t.Contains("gene") ||
        t.Contains("target") || t.Contains("carrier") || t.Contains("transporter") ||
        t.Contains("kit") || t.Contains("device") || t.Contains("company")) return false;
    return true;
}

void LoadVocabularyCsv(
    string zipPath,
    Dictionary<string,string> canonCsv,
    Dictionary<string,List<string>> synsCsv,
    Dictionary<string,string> typeCsv)
{
    if (!File.Exists(zipPath))
    {
        Console.WriteLine($"[VOCAB] File not found: {zipPath}. Skipping vocabulary load.");
        return;
    }
    Console.WriteLine("[VOCAB] Loading vocabulary CSV…");

    using var z = ZipFile.OpenRead(zipPath);
    var entry = z.Entries.FirstOrDefault(e => e.FullName.EndsWith(".csv", StringComparison.OrdinalIgnoreCase));
    if (entry is null) { Console.WriteLine("[VOCAB] No .csv inside zip. Skipping."); return; }

    using var s = entry.Open();
    using var r = new StreamReader(s, Encoding.UTF8, true);

    var header = r.ReadLine();
    if (header is null) { Console.WriteLine("[VOCAB] Empty file."); return; }

    var headers = SplitCsvLine(header).Select(NormHeader).ToList();
    var idxByName = headers.Select((h,i) => (h,i)).ToDictionary(t => t.h, t => t.i);

    int Col(params string[] aliases)
    {
        foreach (var a in aliases.Select(NormHeader))
            if (idxByName.TryGetValue(a, out var ix)) return ix;
        return -1;
    }

    int iId   = Col("drugbank id", "accession number", "id", "drugbankid");
    int iName = Col("name", "common name", "drug name");
    int iType = Col("type", "drug type", "category");
    var synCols = new int[] {
        Col("synonyms"), Col("synonym"),
        Col("brand names"), Col("brands"),
        Col("international brands"), Col("international brand names"),
        Col("product names")
    }.Where(x => x >= 0).Distinct().ToArray();

    if (iId < 0 || iName < 0)
    {
        Console.WriteLine("[VOCAB] Couldn’t find required columns. Headers were:");
        for (int i = 0; i < headers.Count; i++) Console.WriteLine($"  [{i}] {headers[i]}");
        Console.WriteLine("[VOCAB] Skipping.");
        return;
    }

    string? line;
    int kept = 0, skipped = 0;
    while ((line = r.ReadLine()) is not null)
    {
        var cells = SplitCsvLine(line);
        string Cell(int i) => (i >= 0 && i < cells.Count) ? cells[i].Trim() : "";

        var id   = Cell(iId);
        var name = Cell(iName);
        var typ  = Cell(iType);

        if (string.IsNullOrWhiteSpace(id)) continue;
        if (!LooksLikeDrugType(typ)) { skipped++; continue; }

        if (!canonCsv.ContainsKey(id) && !string.IsNullOrWhiteSpace(name))
            canonCsv[id] = name;

        foreach (var sc in synCols)
        {
            foreach (var syn in SplitSynonyms(Cell(sc)))
            {
                if (!synsCsv.TryGetValue(id, out var list))
                    synsCsv[id] = list = new List<string>();
                if (!list.Contains(syn, StringComparer.Ordinal)) list.Add(syn);
            }
        }

        if (!string.IsNullOrWhiteSpace(typ))
            typeCsv[id] = typ;

        kept++;
    }

    Console.WriteLine($"[VOCAB] Loaded: kept={kept}, skipped(non-drug)={skipped}");
}

// ----------------- XML parse (IDs + interactions) -----------------
static IEnumerable<string> SplitPossibleIds(string s)
{
    if (string.IsNullOrWhiteSpace(s)) yield break;
    foreach (var part in Regex.Split(s, @"[;,|\s]+"))
    {
        var t = part.Trim();
        if (t.Length == 0) continue;
        if (Regex.IsMatch(t, @"^DB\d{5}$", RegexOptions.IgnoreCase)) yield return t.ToUpperInvariant();
    }
}

void ProcessDrug(XmlReader sub)
{
    sub.Read();
    if (!(sub.NodeType == XmlNodeType.Element && sub.LocalName == "drug")) return;

    int baseDepth = sub.Depth;
    string? primaryId = null;
    string? canon = null;
    bool gotTopLevelName = false;

    var allIds = new List<string>(8);
    var syns   = new List<string>(32);
    var ix     = new List<(string partnerId, string? desc, string? sev)>(64);

    while (sub.Read())
    {
        if (sub.NodeType != XmlNodeType.Element) continue;
        var ln = sub.LocalName;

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

        if (ln == "name" && sub.Depth == baseDepth + 1 && !gotTopLevelName)
        {
            var n = ReadElementTextAndSkip(sub).Trim();
            if (!string.IsNullOrEmpty(n))
            {
                canon = n;
                gotTopLevelName = true;
            }
            continue;
        }

        if (USE_XML_SYNONYMS && ln == "synonym")
        {
            var s = ReadElementTextAndSkip(sub).Trim();
            if (IsGoodSynonym(s)) syns.Add(s);
            continue;
        }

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
                }
            }
            sub.Skip();
            continue;
        }

        if (ln == "drug-interaction")
        {
            using var ixSub = sub.ReadSubtree();
            ixSub.Read();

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
                }
                else if (iln == "description") desc = ReadElementTextAndSkip(ixSub);
                else if (iln == "severity")    sev  = ReadElementTextAndSkip(ixSub);
            }
            sub.Skip();

            foreach (var pid in partnerIds)
            {
                if (string.IsNullOrWhiteSpace(pid)) continue;
                if (allIds.Contains(pid)) continue; // skip self/salt
                ix.Add((pid, desc, sev));
            }
            continue;
        }

        if (ln == "drug-interactions") { continue; }
    }

    if (primaryId is null) return;

    // CSV overrides name/synonyms
    if (typeCsv.TryGetValue(primaryId, out var typCsv) && !LooksLikeDrugType(typCsv)) return;
    if (canonCsv.TryGetValue(primaryId, out var csvName) && !string.IsNullOrWhiteSpace(csvName))
        canon = csvName;
    if (synsCsv.TryGetValue(primaryId, out var csvSyns)) syns.AddRange(csvSyns);

    if (string.IsNullOrWhiteSpace(canon))
    {
        var picked = PickNiceCanonical(syns);
        if (!string.IsNullOrWhiteSpace(picked)) canon = picked;
    }
    canon ??= primaryId;

    foreach (var id in allIds.Distinct(StringComparer.Ordinal))
        aliasToPrimary[id] = primaryId;
    aliasToPrimary[primaryId] = primaryId;

    idToName[primaryId] = canon;
    syns.Add(canon);
    foreach (var s in syns)
    {
        var n = Norm(s);
        if (n.Length == 0) continue;
        nameRows.Add((primaryId, n));
    }

    foreach (var (pidRaw, desc, sevText) in ix)
    {
        var a = string.CompareOrdinal(primaryId, pidRaw) < 0 ? primaryId : pidRaw;
        var b = a == primaryId ? pidRaw : primaryId;
var sev = MapSeverity(sevText, desc);
if (sev == "unknown") continue;  // <- add this line to drop unknowns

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

// ===== Load CSV first, then XML =====
LoadVocabularyCsv(vocabZip, canonCsv, synsCsv, typeCsv);

if (!File.Exists(zipPath)) throw new FileNotFoundException("ZIP not found", zipPath);

Console.WriteLine("Opening ZIP…");
using var zip = ZipFile.OpenRead(zipPath);
var entry = zip.Entries.OrderByDescending(e => e.Length)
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

// Canonicalize pairs (alias salts to primaries; no stereochemistry families)
Console.WriteLine("Canonicalizing interaction pairs…");
string Canon(string id) => aliasToPrimary.TryGetValue(id, out var prim) ? prim : id;

var interactions = new Dictionary<(string a, string b), (string sev, string? summary)>(interactionsRaw.Count);
int dropSame = 0, mergedStronger = 0, keptPairs = 0;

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

Console.WriteLine($"Canonical pairs: unique={interactions.Count:N0}, keptNew={keptPairs:N0}, mergedStronger={mergedStronger:N0}, dropSame={dropSame:N0}");

// Safety: ensure every ID in interactions exists in drugs
int added = 0;
foreach (var (a, b) in interactions.Keys)
{
    if (!idToName.ContainsKey(a)) { idToName[a] = a; added++; }
    if (!idToName.ContainsKey(b)) { idToName[b] = b; added++; }
}
Console.WriteLine($"Safety fill: added {added} missing drug IDs.");

// ----------------- DB -----------------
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
catch {}

// Ensure tables (no drug_keys)
await EnsureTablesAsync(conn);

// clean refresh (truncate in FK-friendly order)
Console.WriteLine("Truncating target tables…");
await using (var tcmd = new NpgsqlCommand(@"
    TRUNCATE TABLE public.interactions, public.drug_names, public.drugs;
", conn))
{
    await tcmd.ExecuteNonQueryAsync();
}

// Import DRUGS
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

// Import DRUG_NAMES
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

// Import INTERACTIONS
// ----------------- Import INTERACTIONS (CHUNKED to avoid long-running single COPY) -----------------
Console.WriteLine("Importing INTERACTIONS…");

// how many rows per COPY batch
const int CHUNK = 100_000;

// optional: long overall timeout for this phase
using var ctsCopy = new CancellationTokenSource(TimeSpan.FromHours(2));

int written = 0;
int inChunk = 0;

// start first importer
await using var firstImp = conn.BeginBinaryImport(
    "copy public.interactions (a_id,b_id,severity,summary) from stdin (format binary)");
var imp = firstImp;

foreach (var (key, val) in interactions)
{
    imp.StartRow();
    imp.Write(key.a, NpgsqlTypes.NpgsqlDbType.Text);
    imp.Write(key.b, NpgsqlTypes.NpgsqlDbType.Text);
    imp.Write(val.sev, NpgsqlTypes.NpgsqlDbType.Text);
    imp.Write(val.summary ?? "", NpgsqlTypes.NpgsqlDbType.Text);

    written++;
    inChunk++;

    if (inChunk >= CHUNK)
    {
        // finish this chunk and start a new importer
        await imp.CompleteAsync(ctsCopy.Token);
        await imp.DisposeAsync();

        Console.WriteLine($"  wrote {written:N0} rows… (flushed)");

        // start a fresh COPY for the next chunk
        imp = conn.BeginBinaryImport(
            "copy public.interactions (a_id,b_id,severity,summary) from stdin (format binary)");
        inChunk = 0;
    }
}

// flush last partial chunk
await imp.CompleteAsync(ctsCopy.Token);
await imp.DisposeAsync();

Console.WriteLine($"Import complete. Rows: drugs={idToName.Count:N0}, names={nameRows.Count:N0}, interactions={written:N0}");


// ----- DB schema (no drug_keys) -----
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
