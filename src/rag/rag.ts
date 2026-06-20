interface Document {
  id: string;
  title: string;
  content: string;
}

interface Chunk {
  docId: string;
  docTitle: string;
  text: string;
  chunkIndex: number;
}

const DOCUMENTS: Document[] = [
  {
    id: "doc1",
    title: "Maximum Allowable Operating Pressure (MAOP) Standards",
    content:
      "Enbridge gas transmission pipelines operate under strict MAOP limits defined by CER regulations, with high-pressure transmission segments capped at 9,000 kPa using a design factor of 0.72 for Class 1 locations. Any segment sustaining pressure above 7,500 kPa for more than two hours triggers an automatic pressure relief event and a mandatory incident report to the control room. Seasonal pressure derating applies to segments crossing waterbodies during spring flood conditions.",
  },
  {
    id: "doc2",
    title: "Pressure Monitoring and Alert Thresholds",
    content:
      "Continuous SCADA monitoring tracks pipeline pressure at all compressor stations and intermediate block valve sites across the transmission network. Warning alerts are generated when pressure exceeds 90% of MAOP, and critical alerts activate at 95% of MAOP requiring immediate operator response and potential segment isolation. Pressure fluctuations greater than 500 kPa within a 10-minute window are flagged automatically for leak-detection analysis.",
  },
  {
    id: "doc3",
    title: "Inline Inspection (ILI) Scheduling",
    content:
      "All Enbridge high-pressure gas transmission pipelines require inline inspection using instrumented pigs on a maximum 7-year cycle per CER regulations, with results uploaded to the integrity management database within 90 days of each run. Segments with active corrosion indicators or prior anomaly findings are placed on an accelerated 3-year ILI schedule and flagged for enhanced cathodic protection review. ILI runs must be completed within 30 days of the scheduled window or the segment is subject to pressure reduction until inspection is completed.",
  },
  {
    id: "doc4",
    title: "Preventive Maintenance Procedures",
    content:
      "Compressor unit preventive maintenance is performed on 2,000 operating-hour intervals, covering valve inspection, lube oil analysis, and seal integrity checks recorded in the CMMS. Block valve actuator testing occurs quarterly with full stroke verification, and any actuator failing the 15-second close-time criterion is flagged for immediate repair. Dehydration unit molecular sieve replacement is scheduled annually to prevent hydrate formation and maintain gas quality specifications.",
  },
  {
    id: "doc5",
    title: "Flow Rate Standards and Capacity Management",
    content:
      "Nominal throughput for Class 900 transmission segments is rated between 1,100 and 1,400 m³/h depending on pipeline diameter and compressor configuration. Flow rates below 600 m³/h on an active segment indicate potential blockage, compressor trip, or upstream supply disruption and require a controller investigation within 15 minutes. Capacity allocation and curtailment decisions follow the Enbridge Tariff Order and must be communicated to shippers at least 24 hours in advance.",
  },
  {
    id: "doc6",
    title: "Emergency Shutdown and Gas Leak Response",
    content:
      "In the event of a confirmed gas leak or pipeline rupture, operators must initiate Emergency Shutdown (ESD) within 5 minutes of detection and notify the Canada Energy Regulator within 1 hour of the event. Isolation of the affected segment is achieved via remote activation of block valves from the SCADA control room, followed by field crew dispatch for physical valve confirmation and pressure bleed-down monitoring. A public safety exclusion zone of 300 metres is established immediately and maintained until the segment is fully depressurized and the release secured.",
  },
];

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2);
}

function buildTermFrequency(tokens: string[]): Record<string, number> {
  const tf: Record<string, number> = {};
  for (const token of tokens) {
    tf[token] = (tf[token] ?? 0) + 1;
  }
  return tf;
}

// Splits a document's content into word-count-bounded chunks.
export function chunkDocument(doc: Document, chunkSize = 60): Chunk[] {
  const words = doc.content.split(/\s+/);
  const chunks: Chunk[] = [];
  let chunkIndex = 0;
  for (let i = 0; i < words.length; i += chunkSize) {
    chunks.push({
      docId: doc.id,
      docTitle: doc.title,
      text: words.slice(i, i + chunkSize).join(" "),
      chunkIndex,
    });
    chunkIndex++;
  }
  return chunks;
}

const ALL_CHUNKS: Chunk[] = DOCUMENTS.flatMap((doc) => chunkDocument(doc));

function buildVocabulary(chunks: Chunk[]): string[] {
  const vocab = new Set<string>();
  for (const chunk of chunks) {
    for (const token of tokenize(chunk.text)) {
      vocab.add(token);
    }
  }
  return Array.from(vocab);
}

const VOCABULARY: string[] = buildVocabulary(ALL_CHUNKS);

function toVector(text: string): number[] {
  const tf = buildTermFrequency(tokenize(text));
  return VOCABULARY.map((term) => tf[term] ?? 0);
}

export function computeSimilarity(vecA: number[], vecB: number[]): number {
  let dot = 0;
  let magA = 0;
  let magB = 0;
  for (let i = 0; i < vecA.length; i++) {
    dot += vecA[i] * vecB[i];
    magA += vecA[i] * vecA[i];
    magB += vecB[i] * vecB[i];
  }
  if (magA === 0 || magB === 0) return 0;
  return dot / (Math.sqrt(magA) * Math.sqrt(magB));
}

export function retrieveRelevantChunks(query: string, topK: number): Chunk[] {
  const queryVec = toVector(query);
  const scored = ALL_CHUNKS.map((chunk) => ({
    chunk,
    score: computeSimilarity(queryVec, toVector(chunk.text)),
  }));
  scored.sort((a, b) => b.score - a.score);
  return scored.slice(0, topK).map((s) => s.chunk);
}

export function buildRagContext(query: string): string {
  const chunks = retrieveRelevantChunks(query, 3);
  if (chunks.length === 0) return "";
  const sections = chunks
    .map((c, i) => `[${i + 1}] ${c.docTitle}\n${c.text}`)
    .join("\n\n");
  return `Relevant pipeline operations documentation:\n\n${sections}`;
}
