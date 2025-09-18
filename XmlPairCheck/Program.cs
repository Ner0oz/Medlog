// Program.cs
using System.IO.Compression;
using System.Xml;
using System.Collections.Generic;

static string GetArg(string[] args, string key, string? fallback = null)
{
    var v = args.FirstOrDefault(a => a.StartsWith($"--{key}="))?.Split('=', 2)[1];
    return string.IsNullOrWhiteSpace(v) ? fallback : v;
}

var zipPath = GetArg(args, "zip",
    "/home/ner0/Projects/Senior-Project---Medlog/Drugbank-Data/drugbank_all_full_database.xml.zip");
var idA = GetArg(args, "a", "DB00203"); // Sildenafil
var idB = GetArg(args, "b", "DB00727"); // Nitroglycerin

if (!File.Exists(zipPath))
{
    Console.WriteLine($"ZIP not found: {zipPath}");
    Environment.Exit(1);
}

using var zip = ZipFile.OpenRead(zipPath);
var entry = zip.Entries
    .OrderByDescending(e => e.Length)
    .FirstOrDefault(e => e.FullName.EndsWith(".xml", StringComparison.OrdinalIgnoreCase));

if (entry is null)
{
    Console.WriteLine("No .xml entry inside ZIP.");
    Environment.Exit(1);
}

bool? aListsB = null, bListsA = null;

Console.WriteLine($"Scanning {entry.FullName} for {idA} ↔ {idB}…");

using var stream = entry.Open();
var settings = new XmlReaderSettings { IgnoreWhitespace = true, IgnoreComments = true, DtdProcessing = DtdProcessing.Ignore };
using var r = XmlReader.Create(stream, settings);

while (r.Read())
{
    if (r.NodeType != XmlNodeType.Element || r.LocalName != "drug") continue;

    using var sub = r.ReadSubtree();
    sub.Read(); // position within <drug>

    // collect all ids in this <drug> block
    var idsInBlock = new HashSet<string>(StringComparer.Ordinal);
    var blockHasPartner = false;

    while (sub.Read())
    {
        if (sub.NodeType != XmlNodeType.Element) continue;

        if (sub.LocalName == "drugbank-id")
        {
            var id = sub.ReadElementContentAsString()?.Trim();
            if (!string.IsNullOrEmpty(id)) idsInBlock.Add(id);
            continue;
        }

        if (sub.LocalName == "drug-interaction")
        {
            using var ix = sub.ReadSubtree();
            string? partnerId = null;
            while (ix.Read())
            {
                if (ix.NodeType == XmlNodeType.Element && ix.LocalName == "drugbank-id")
                    partnerId = ix.ReadElementContentAsString()?.Trim();
            }
            // mark if this block lists the other id
            if (idsInBlock.Contains(idA) && partnerId == idB) { aListsB = true; blockHasPartner = true; }
            if (idsInBlock.Contains(idB) && partnerId == idA) { bListsA = true; blockHasPartner = true; }
        }
    }

    if (idsInBlock.Contains(idA) && aListsB is null && !blockHasPartner) aListsB = false;
    if (idsInBlock.Contains(idB) && bListsA is null && !blockHasPartner) bListsA = false;

    if (aListsB.HasValue && bListsA.HasValue) break; // we’ve seen both blocks
}

Console.WriteLine($"Result:");
Console.WriteLine($"  {idA} lists {idB}? {aListsB}");
Console.WriteLine($"  {idB} lists {idA}? {bListsA}");
