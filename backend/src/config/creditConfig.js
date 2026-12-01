const creditConfig = {
  defaultTariffs: [
    { operation: "legal_search", label: "Legal Search", credits: 5, estimatedInternalCostPaise: 50 },
    { operation: "judgment_view", label: "Judgment Retrieval", credits: 3, estimatedInternalCostPaise: 20 },
    { operation: "judgment_original", label: "Original Document Retrieval", credits: 5, estimatedInternalCostPaise: 50 },
    { operation: "judgment_fragments", label: "Document Fragments", credits: 2, estimatedInternalCostPaise: 5 },
    { operation: "judgment_metadata", label: "Document Metadata", credits: 1, estimatedInternalCostPaise: 2 },
    { operation: "ai_ask", label: "JURION AI Question", credits: 20, estimatedInternalCostPaise: 150 },
    { operation: "judgment_analysis", label: "Judgment Analysis", credits: 30, estimatedInternalCostPaise: 250 },
    { operation: "document_analysis", label: "Document Analysis", credits: 40, estimatedInternalCostPaise: 350 },
    { operation: "case_comparison", label: "Case Comparison", credits: 45, estimatedInternalCostPaise: 400 },
    { operation: "citation_research", label: "Citation Research", credits: 25, estimatedInternalCostPaise: 200 },
  ],
  reservationTtlMinutes: 15,
};

module.exports = creditConfig;

