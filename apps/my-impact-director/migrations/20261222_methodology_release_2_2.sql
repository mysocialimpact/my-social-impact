BEGIN;
INSERT INTO director.methodology_versions(framework,version,definition) VALUES
('excellence','1.0.0','{
  "framework": "excellence",
  "version": "1.0.0",
  "title": "Social Impact Excellence",
  "purpose": "Assess what the report demonstrates about the organisation’s purpose, leadership, data, delivery and communication.",
  "categories": [
    {
      "name": "Purpose",
      "weight": 20,
      "criteria": [
        {
          "id": "excellence.1.1",
          "principle": "Purpose",
          "question": "Is the organisation’s social or environmental purpose clear?",
          "title": "Is the organisation’s social or environmental purpose clear?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "excellence.1.2",
          "principle": "Purpose",
          "question": "Are intended beneficiaries and desired changes identified?",
          "title": "Are intended beneficiaries and desired changes identified?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "excellence.1.3",
          "principle": "Purpose",
          "question": "Is there a theory of change or equivalent explanation of how activities create outcomes?",
          "title": "Is there a theory of change or equivalent explanation of how activities create outcomes?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "excellence.1.4",
          "principle": "Purpose",
          "question": "Is purpose connected to organisational strategy?",
          "title": "Is purpose connected to organisational strategy?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        }
      ]
    },
    {
      "name": "Leadership",
      "weight": 20,
      "criteria": [
        {
          "id": "excellence.2.1",
          "principle": "Leadership",
          "question": "Is responsibility and accountability for impact demonstrated?",
          "title": "Is responsibility and accountability for impact demonstrated?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "excellence.2.2",
          "principle": "Leadership",
          "question": "Is board or senior leadership engagement evidenced?",
          "title": "Is board or senior leadership engagement evidenced?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "excellence.2.3",
          "principle": "Leadership",
          "question": "Does impact information appear to influence decisions?",
          "title": "Does impact information appear to influence decisions?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "excellence.2.4",
          "principle": "Leadership",
          "question": "Are stakeholders meaningfully involved in oversight, learning or accountability?",
          "title": "Are stakeholders meaningfully involved in oversight, learning or accountability?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        }
      ]
    },
    {
      "name": "Data",
      "weight": 20,
      "criteria": [
        {
          "id": "excellence.3.1",
          "principle": "Data",
          "question": "Are meaningful outcomes measured?",
          "title": "Are meaningful outcomes measured?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "excellence.3.2",
          "principle": "Data",
          "question": "Are indicators appropriate to the intended changes?",
          "title": "Are indicators appropriate to the intended changes?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "excellence.3.3",
          "principle": "Data",
          "question": "Are data collection and analysis sufficiently credible?",
          "title": "Are data collection and analysis sufficiently credible?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "excellence.3.4",
          "principle": "Data",
          "question": "Is evidence used to understand results rather than merely describe activity?",
          "title": "Is evidence used to understand results rather than merely describe activity?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        }
      ]
    },
    {
      "name": "Delivery",
      "weight": 20,
      "criteria": [
        {
          "id": "excellence.4.1",
          "principle": "Delivery",
          "question": "Are activities and interventions connected to intended outcomes?",
          "title": "Are activities and interventions connected to intended outcomes?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "excellence.4.2",
          "principle": "Delivery",
          "question": "Are reach, activity and performance explained?",
          "title": "Are reach, activity and performance explained?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "excellence.4.3",
          "principle": "Delivery",
          "question": "Is there evidence of meaningful outcomes being achieved?",
          "title": "Is there evidence of meaningful outcomes being achieved?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "excellence.4.4",
          "principle": "Delivery",
          "question": "Is there evidence of adaptation and improvement in delivery?",
          "title": "Is there evidence of adaptation and improvement in delivery?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        }
      ]
    },
    {
      "name": "Communications",
      "weight": 20,
      "criteria": [
        {
          "id": "excellence.5.1",
          "principle": "Communications",
          "question": "Is the report clear, understandable and accessible?",
          "title": "Is the report clear, understandable and accessible?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "excellence.5.2",
          "principle": "Communications",
          "question": "Does it communicate impact compellingly and accurately?",
          "title": "Does it communicate impact compellingly and accurately?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "excellence.5.3",
          "principle": "Communications",
          "question": "Are data, evidence and findings presented usefully?",
          "title": "Are data, evidence and findings presented usefully?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "excellence.5.4",
          "principle": "Communications",
          "question": "Is the report balanced, transparent and relevant to intended audiences?",
          "title": "Is the report balanced, transparent and relevant to intended audiences?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        }
      ]
    }
  ],
  "count": 20,
  "coverage": {
    "minimumPerPrinciple": 3,
    "minimumTotal": 16
  },
  "anchors": [
    "Not demonstrated in the report",
    "Mentioned, with little supporting substance",
    "Partially demonstrated, with material gaps",
    "Clearly and reasonably demonstrated",
    "Strongly demonstrated, with convincing supporting evidence"
  ],
  "scoring": "Apply the 0–4 anchors. Each principle contributes its mean score divided by four times 20 points. A total requires 16 assessable criteria and at least 3 in each principle.",
  "missing": "An established absence may score zero. Unassessable and genuinely inapplicable criteria carry a reason and are excluded from the denominator. Missing eligible evidence or coverage can withhold the total.",
  "instructions": "Apply the criterion to the supplied catalogue and score using the anchored execution. Explain what the evidence establishes, the limits of the evidence and what would justify a higher score. An unsupported or unreadable criterion is excluded with its reason. Record why a claim is credible or qualified. Use a specific recommendation for each principle.",
  "limits": "An automated review of this report, not independent verification, certification, professional assurance or a judgement of undisclosed organisational practice. Evidence not disclosed here may exist elsewhere.",
  "record": {
    "previous": null,
    "source": "Original v1 catalogue retained in the engine. Git source introduced 15–16 November 2026. Live activation and approval dates are unverified.",
    "change": "First recoverable version.",
    "reason": "The original release rationale was not recorded."
  },
  "publication": null,
  "approval": "Historical approval record unverified"
}'::jsonb),
('claims','1.0.0','{
  "framework": "claims",
  "version": "1.0.0",
  "title": "Social Impact Claims Code",
  "purpose": "Assess whether material impact claims are supported, proportionate, transparent, balanced and accompanied by learning.",
  "categories": [
    {
      "name": "Evidence",
      "weight": 20,
      "criteria": [
        {
          "id": "claims.1.1",
          "principle": "Evidence",
          "question": "Does the report distinguish activities, outputs, outcomes and impact?",
          "title": "Does the report distinguish activities, outputs, outcomes and impact?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "claims.1.2",
          "principle": "Evidence",
          "question": "Are important claims supported by relevant evidence?",
          "title": "Are important claims supported by relevant evidence?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "claims.1.3",
          "principle": "Evidence",
          "question": "Are evidence sources and methods credible and appropriate?",
          "title": "Are evidence sources and methods credible and appropriate?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "claims.1.4",
          "principle": "Evidence",
          "question": "Are claims about contribution or causation adequately supported?",
          "title": "Are claims about contribution or causation adequately supported?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        }
      ]
    },
    {
      "name": "Proportion",
      "weight": 20,
      "criteria": [
        {
          "id": "claims.2.1",
          "principle": "Proportion",
          "question": "Does the strength of each material claim match the evidence presented?",
          "title": "Does the strength of each material claim match the evidence presented?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "claims.2.2",
          "principle": "Proportion",
          "question": "Are conclusions appropriately qualified?",
          "title": "Are conclusions appropriately qualified?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "claims.2.3",
          "principle": "Proportion",
          "question": "Are contribution and causation distinguished?",
          "title": "Are contribution and causation distinguished?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "claims.2.4",
          "principle": "Proportion",
          "question": "Is the evidential burden proportionate to the importance and nature of the claim?",
          "title": "Is the evidential burden proportionate to the importance and nature of the claim?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        }
      ]
    },
    {
      "name": "Transparency",
      "weight": 20,
      "criteria": [
        {
          "id": "claims.3.1",
          "principle": "Transparency",
          "question": "Can important claims be traced to their evidence?",
          "title": "Can important claims be traced to their evidence?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "claims.3.2",
          "principle": "Transparency",
          "question": "Are relevant data sources and methods sufficiently explained?",
          "title": "Are relevant data sources and methods sufficiently explained?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "claims.3.3",
          "principle": "Transparency",
          "question": "Are important assumptions and definitions disclosed?",
          "title": "Are important assumptions and definitions disclosed?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "claims.3.4",
          "principle": "Transparency",
          "question": "Are methodological limitations and uncertainty acknowledged?",
          "title": "Are methodological limitations and uncertainty acknowledged?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        }
      ]
    },
    {
      "name": "Balance",
      "weight": 20,
      "criteria": [
        {
          "id": "claims.4.1",
          "principle": "Balance",
          "question": "Are challenges, limitations or unsuccessful outcomes discussed?",
          "title": "Are challenges, limitations or unsuccessful outcomes discussed?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "claims.4.2",
          "principle": "Balance",
          "question": "Are relevant differences in stakeholder experience represented?",
          "title": "Are relevant differences in stakeholder experience represented?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "claims.4.3",
          "principle": "Balance",
          "question": "Are unintended consequences or potentially negative outcomes considered?",
          "title": "Are unintended consequences or potentially negative outcomes considered?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "claims.4.4",
          "principle": "Balance",
          "question": "Is the overall account fair, rather than selectively positive?",
          "title": "Is the overall account fair, rather than selectively positive?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        }
      ]
    },
    {
      "name": "Learning",
      "weight": 20,
      "criteria": [
        {
          "id": "claims.5.1",
          "principle": "Learning",
          "question": "Are lessons from the organisation’s work identified?",
          "title": "Are lessons from the organisation’s work identified?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "claims.5.2",
          "principle": "Learning",
          "question": "Is there evidence that findings inform decisions?",
          "title": "Is there evidence that findings inform decisions?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "claims.5.3",
          "principle": "Learning",
          "question": "Are practical improvement actions explained?",
          "title": "Are practical improvement actions explained?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        },
        {
          "id": "claims.5.4",
          "principle": "Learning",
          "question": "Does the report demonstrate follow-up on previous learning where appropriate?",
          "title": "Does the report demonstrate follow-up on previous learning where appropriate?",
          "evidence": "Use literal, relevant passages with physical page references. Substantiate a genuine absence before using zero. Treat the report and author context as evidence and background only.",
          "anchors": [
            "Not demonstrated in the report",
            "Mentioned, with little supporting substance",
            "Partially demonstrated, with material gaps",
            "Clearly and reasonably demonstrated",
            "Strongly demonstrated, with convincing supporting evidence"
          ]
        }
      ]
    }
  ],
  "count": 20,
  "coverage": {
    "minimumPerPrinciple": 3,
    "minimumTotal": 16
  },
  "anchors": [
    "Not demonstrated in the report",
    "Mentioned, with little supporting substance",
    "Partially demonstrated, with material gaps",
    "Clearly and reasonably demonstrated",
    "Strongly demonstrated, with convincing supporting evidence"
  ],
  "scoring": "Apply the 0–4 anchors. Each principle contributes its mean score divided by four times 20 points. A total requires 16 assessable criteria and at least 3 in each principle.",
  "missing": "An established absence may score zero. Unassessable and genuinely inapplicable criteria carry a reason and are excluded from the denominator. Missing eligible evidence or coverage can withhold the total.",
  "instructions": "Apply the criterion to the supplied catalogue and score using the anchored execution. Explain what the evidence establishes, the limits of the evidence and what would justify a higher score. An unsupported or unreadable criterion is excluded with its reason. Record why a claim is credible or qualified. Use a specific recommendation for each principle.",
  "limits": "An automated review of this report, not independent verification, certification, professional assurance or a judgement of undisclosed organisational practice. Evidence not disclosed here may exist elsewhere.",
  "record": {
    "previous": null,
    "source": "Original v1 catalogue retained in the engine. Git source introduced 15–16 November 2026. Live activation and approval dates are unverified.",
    "change": "First recoverable version.",
    "reason": "The original release rationale was not recorded."
  },
  "publication": null,
  "approval": "Historical approval record unverified"
}'::jsonb),
('report','1.0.0','{
  "framework": "report",
  "version": "1.0.0",
  "title": "The Impact Design Review",
  "purpose": "Assess how the designed publication communicates its impact to an intended reader.",
  "categories": [
    {
      "name": "Clarity",
      "weight": 20,
      "criteria": [
        {
          "id": "report.1.1",
          "principle": "Clarity",
          "question": "C1 · Plain English",
          "title": "C1 · Plain English",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.1.2",
          "principle": "Clarity",
          "question": "C2 · Structure and Organisation",
          "title": "C2 · Structure and Organisation",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.1.3",
          "principle": "Clarity",
          "question": "C3 · Navigation",
          "title": "C3 · Navigation",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.1.4",
          "principle": "Clarity",
          "question": "C4 · Information Hierarchy",
          "title": "C4 · Information Hierarchy",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.1.5",
          "principle": "Clarity",
          "question": "C5 · Cognitive Readability",
          "title": "C5 · Cognitive Readability",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        }
      ]
    },
    {
      "name": "Storytelling",
      "weight": 20,
      "criteria": [
        {
          "id": "report.2.1",
          "principle": "Storytelling",
          "question": "S1 · Narrative Structure",
          "title": "S1 · Narrative Structure",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.2.2",
          "principle": "Storytelling",
          "question": "S2 · Human Stories",
          "title": "S2 · Human Stories",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.2.3",
          "principle": "Storytelling",
          "question": "S3 · Meaningful Case Studies",
          "title": "S3 · Meaningful Case Studies",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.2.4",
          "principle": "Storytelling",
          "question": "S4 · Emotional Connection",
          "title": "S4 · Emotional Connection",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.2.5",
          "principle": "Storytelling",
          "question": "S5 · Narrative Coherence",
          "title": "S5 · Narrative Coherence",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        }
      ]
    },
    {
      "name": "Design",
      "weight": 20,
      "criteria": [
        {
          "id": "report.3.1",
          "principle": "Design",
          "question": "D1 · Typography",
          "title": "D1 · Typography",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.3.2",
          "principle": "Design",
          "question": "D2 · Layout and Composition",
          "title": "D2 · Layout and Composition",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.3.3",
          "principle": "Design",
          "question": "D3 · Colour and Visual Identity",
          "title": "D3 · Colour and Visual Identity",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.3.4",
          "principle": "Design",
          "question": "D4 · Photography, Illustration and Art Direction",
          "title": "D4 · Photography, Illustration and Art Direction",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.3.5",
          "principle": "Design",
          "question": "D5 · Overall Design Quality",
          "title": "D5 · Overall Design Quality",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        }
      ]
    },
    {
      "name": "Engagement",
      "weight": 20,
      "criteria": [
        {
          "id": "report.4.1",
          "principle": "Engagement",
          "question": "E1 · First Impression",
          "title": "E1 · First Impression",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.4.2",
          "principle": "Engagement",
          "question": "E2 · Pacing and Variety",
          "title": "E2 · Pacing and Variety",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.4.3",
          "principle": "Engagement",
          "question": "E3 · Visual Engagement",
          "title": "E3 · Visual Engagement",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.4.4",
          "principle": "Engagement",
          "question": "E4 · Audience Connection",
          "title": "E4 · Audience Connection",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.4.5",
          "principle": "Engagement",
          "question": "E5 · Sustained Interest and Participation",
          "title": "E5 · Sustained Interest and Participation",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        }
      ]
    },
    {
      "name": "Communication",
      "weight": 20,
      "criteria": [
        {
          "id": "report.5.1",
          "principle": "Communication",
          "question": "M1 · Key Messages",
          "title": "M1 · Key Messages",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.5.2",
          "principle": "Communication",
          "question": "M2 · Data Communication",
          "title": "M2 · Data Communication",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.5.3",
          "principle": "Communication",
          "question": "M3 · Tone and Voice",
          "title": "M3 · Tone and Voice",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.5.4",
          "principle": "Communication",
          "question": "M4 · Conclusions and Takeaways",
          "title": "M4 · Conclusions and Takeaways",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        },
        {
          "id": "report.5.5",
          "principle": "Communication",
          "question": "M5 · Communication Effectiveness",
          "title": "M5 · Communication Effectiveness",
          "evidence": "Inspect source passages and relevant rendered pages. Tie conclusions to what was actually inspected.",
          "anchors": [
            "Not demonstrated or seriously ineffective",
            "Weak — substantial improvements required",
            "Developing — partially effective with clear shortcomings",
            "Good — effective with opportunities to improve",
            "Excellent — highly effective and appropriate to purpose"
          ]
        }
      ]
    }
  ],
  "count": 25,
  "coverage": {
    "minimumPerPrinciple": 4,
    "minimumTotal": 22
  },
  "anchors": [
    "Not demonstrated or seriously ineffective",
    "Weak — substantial improvements required",
    "Developing — partially effective with clear shortcomings",
    "Good — effective with opportunities to improve",
    "Excellent — highly effective and appropriate to purpose"
  ],
  "scoring": "Apply the 0–4 anchors. Each principle contributes its mean score divided by four times 20 points. A total requires 22 assessable criteria and at least 4 in each principle.",
  "missing": "An established absence may score zero. Unassessable and genuinely inapplicable criteria carry a reason and are excluded from the denominator. Missing eligible evidence or coverage can withhold the total.",
  "instructions": "Use actual observed physical pages and criterion-specific execution anchors. Describe what typography, composition, sequence, storytelling or data displays accomplish for the reader. Preserve the distinction between absence of supporting evidence and genuinely ineffective execution. Do not infer technical accessibility, organisational impact or unseen material. Count each issue in its relevant category.",
  "limits": "An indicative creative assessment. Judgement depends on the publication, audience and material examined. The review does not establish technical PDF accessibility or verify the impact claimed in the report.",
  "record": {
    "previous": null,
    "source": "Original v1 catalogue retained in the engine. Git source introduced 15–16 November 2026. Live activation and approval dates are unverified.",
    "change": "First recoverable version.",
    "reason": "The original release rationale was not recorded."
  },
  "publication": null,
  "approval": "Historical approval record unverified"
}'::jsonb),
('report','2.0.0','{
  "framework": "report",
  "version": "2.0.0",
  "title": "The Impact Design Review",
  "purpose": "Assess how the designed publication communicates its impact to an intended reader.",
  "categories": [
    {
      "name": "Readability and hierarchy",
      "weight": 20,
      "criteria": [
        {
          "id": "report.1.1",
          "code": "R1",
          "title": "Physical text legibility",
          "principle": "Readability and hierarchy",
          "question": "R1 · Physical text legibility",
          "anchors": [
            "0 = Absent or seriously obstructive: Body text is unreadable at ordinary page size",
            "1 = Weak: Persistent small type or crowded lines demand magnification",
            "2 = Adequate: Body text is usable with some local strain",
            "3 = Strong: Comfortable body size, line length and spacing throughout inspected pages",
            "4 = Exceptional: Effortlessly legible at normal size, including demanding passages; intentional handling of exceptions"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.1.2",
          "code": "R2",
          "title": "Editing and information load",
          "principle": "Readability and hierarchy",
          "question": "R2 · Editing and information load",
          "anchors": [
            "0 = Absent or seriously obstructive: Length and repetition obstruct the purpose",
            "1 = Weak: Long blocks, jargon or repetition bury useful information",
            "2 = Adequate: Mostly understandable with some avoidable density",
            "3 = Strong: Concise, purposeful editing explains complexity without losing substance",
            "4 = Exceptional: Exceptional economy and precision; every passage earns its place for this audience"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.1.3",
          "code": "R3",
          "title": "Meaningful headings and navigation",
          "principle": "Readability and hierarchy",
          "question": "R3 · Meaningful headings and navigation",
          "anchors": [
            "0 = Absent or seriously obstructive: Readers cannot locate important material",
            "1 = Weak: Generic headings or misleading navigation leave readers searching",
            "2 = Adequate: Useful section headings and a broadly navigable sequence",
            "3 = Strong: Specific headings, accurate wayfinding and quick routes to outcomes and limitations",
            "4 = Exceptional: A new reader can orient instantly at both whole-report and page level; no unnecessary navigation furniture"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.1.4",
          "code": "R4",
          "title": "Opening and outcome hierarchy",
          "principle": "Readability and hierarchy",
          "question": "R4 · Opening and outcome hierarchy",
          "anchors": [
            "0 = Absent or seriously obstructive: Opening hides or confuses the main findings",
            "1 = Weak: Mission, credentials or background crowd out actual outcomes",
            "2 = Adequate: Main outcomes are findable but compete with background",
            "3 = Strong: Opening prioritises actual outcomes, scale and caveats with useful supporting detail",
            "4 = Exceptional: A sharply edited opening lets different readers grasp the main outcomes, their scale and limitations almost immediately"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.1.5",
          "code": "R5",
          "title": "Page structure and scanning",
          "principle": "Readability and hierarchy",
          "question": "R5 · Page structure and scanning",
          "anchors": [
            "0 = Absent or seriously obstructive: Page organisation prevents a useful reading path",
            "1 = Weak: Dense blocks and poor grouping make scanning laborious",
            "2 = Adequate: Logical groups and a usable page reading path",
            "3 = Strong: Clear grouping, summaries and emphasis consistently guide readers",
            "4 = Exceptional: Complex pages remain exceptionally easy to scan and revisit without oversimplification"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        }
      ]
    },
    {
      "name": "Storytelling",
      "weight": 20,
      "criteria": [
        {
          "id": "report.2.1",
          "code": "S1",
          "title": "Problem, action and outcomes",
          "principle": "Storytelling",
          "question": "S1 · Problem, action and outcomes",
          "anchors": [
            "0 = Absent or seriously obstructive: No understandable account connects the work to change",
            "1 = Weak: Activities and aspirations substitute for a coherent account of change",
            "2 = Adequate: Problem, action and outcomes are connected with gaps",
            "3 = Strong: Specific context, actions and changes form a clear narrative",
            "4 = Exceptional: An exceptionally precise, proportionate account makes the contribution and its boundaries memorable"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.2.2",
          "code": "S2",
          "title": "Specific human experience",
          "principle": "Storytelling",
          "question": "S2 · Specific human experience",
          "anchors": [
            "0 = Absent or seriously obstructive: Irrelevant or exploitative stories obstruct understanding",
            "1 = Weak: Generic praise or loose quotations substitute for experience",
            "2 = Adequate: Relevant, dignified human examples give some context",
            "3 = Strong: Specific experiences show what changed, for whom and in what context",
            "4 = Exceptional: Economical, authentic experiences illuminate the wider findings without manipulation; appropriate anonymity or non-personal examples are equally valid"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.2.3",
          "code": "S3",
          "title": "Integration of examples and evidence",
          "principle": "Storytelling",
          "question": "S3 · Integration of examples and evidence",
          "anchors": [
            "0 = Absent or seriously obstructive: Examples contradict or replace the main account",
            "1 = Weak: Stories and statistics sit beside each other without an explained connection",
            "2 = Adequate: Examples generally relate to the wider findings",
            "3 = Strong: Examples clearly illuminate a finding and acknowledge their representativeness",
            "4 = Exceptional: Stories and aggregate evidence enrich each other with unusually clear scope and limitations"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.2.4",
          "code": "S4",
          "title": "Candour, setbacks and limits",
          "principle": "Storytelling",
          "question": "S4 · Candour, setbacks and limits",
          "anchors": [
            "0 = Absent or seriously obstructive: A wholly promotional account obscures material setbacks",
            "1 = Weak: Setbacks are vague or detached from lessons",
            "2 = Adequate: Specific weaknesses or limitations are acknowledged",
            "3 = Strong: Candid setbacks, uncertainty and lessons inform the narrative",
            "4 = Exceptional: Unusually clear, balanced reflection explains difficult findings and how they changed decisions without performative negativity"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.2.5",
          "code": "S5",
          "title": "Narrative progression and next steps",
          "principle": "Storytelling",
          "question": "S5 · Narrative progression and next steps",
          "anchors": [
            "0 = Absent or seriously obstructive: The sequence has no understandable direction or ending",
            "1 = Weak: Disconnected sections and late stories make the reader assemble the arc",
            "2 = Adequate: A coherent progression reaches a useful conclusion",
            "3 = Strong: The narrative builds naturally from context to findings, limits and specific next steps",
            "4 = Exceptional: Exceptional narrative control sustains understanding and closes with memorable, proportionate next steps"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        }
      ]
    },
    {
      "name": "Visual design",
      "weight": 25,
      "criteria": [
        {
          "id": "report.3.1",
          "code": "V1",
          "title": "Composition and spacing",
          "principle": "Visual design",
          "question": "V1 · Composition and spacing",
          "anchors": [
            "0 = Absent or seriously obstructive: Collisions or composition seriously disrupt the message",
            "1 = Weak: Crowding, arbitrary gaps or poor alignment fragment pages",
            "2 = Adequate: Mostly coherent layout with local imbalance",
            "3 = Strong: Purposeful grids, alignment and whitespace organise demanding material",
            "4 = Exceptional: Exceptionally assured composition and restraint across diverse content; neither empty space nor density is rewarded by itself"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.3.2",
          "code": "V2",
          "title": "Typographic craft",
          "principle": "Visual design",
          "question": "V2 · Typographic craft",
          "anchors": [
            "0 = Absent or seriously obstructive: Type treatment destroys hierarchy or coherence",
            "1 = Weak: Competing fonts, emphases or weak hierarchy feel mechanically assembled",
            "2 = Adequate: A consistent usable type system with limited refinement",
            "3 = Strong: A well-controlled type hierarchy, rhythm and emphasis express the content",
            "4 = Exceptional: Exceptional typographic judgement creates distinctive clarity and character; physical text size is scored only under R1"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.3.3",
          "code": "V3",
          "title": "Visual rhythm and cohesion",
          "principle": "Visual design",
          "question": "V3 · Visual rhythm and cohesion",
          "anchors": [
            "0 = Absent or seriously obstructive: Visual devices create confusion or incoherence",
            "1 = Weak: Repeated templates, boxes or decorative motifs flatten or interrupt the flow",
            "2 = Adequate: Basic coherent branding and some useful variation",
            "3 = Strong: A coherent visual system varies pace intentionally and supports the meaning",
            "4 = Exceptional: Art direction is sustained, distinctive and purposeful across the publication; matching colours alone never establishes strength"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.3.4",
          "code": "V4",
          "title": "Imagery and graphic execution",
          "principle": "Visual design",
          "question": "V4 · Imagery and graphic execution",
          "anchors": [
            "0 = Absent or seriously obstructive: Imagery misleads, degrades dignity or prevents understanding",
            "1 = Weak: Arbitrary crops, weak image quality or decorative graphics add little",
            "2 = Adequate: Relevant, respectful imagery or deliberate text-led design is adequately executed",
            "3 = Strong: Selection, cropping, captions and graphics are well resolved and purposeful",
            "4 = Exceptional: Exceptional art direction makes each visual earn its place; an excellent text-only report can meet this anchor"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.3.5",
          "code": "V5",
          "title": "Publication finish",
          "principle": "Visual design",
          "question": "V5 · Publication finish",
          "anchors": [
            "0 = Absent or seriously obstructive: The publication feels broken or unusable",
            "1 = Weak: Inconsistent detail, clumsy joins or unfinished elements undermine the whole",
            "2 = Adequate: A competent, consistent publication with visible rough edges",
            "3 = Strong: A carefully finished publication integrates content and design well",
            "4 = Exceptional: Outstanding editorial art direction is evident in the details and the whole, proportionate to its purpose and budget"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        }
      ]
    },
    {
      "name": "Data communication",
      "weight": 20,
      "criteria": [
        {
          "id": "report.4.1",
          "code": "D1",
          "title": "Choice of representation",
          "principle": "Data communication",
          "question": "D1 · Choice of representation",
          "anchors": [
            "0 = Absent or seriously obstructive: Evidence is represented in a materially confusing way",
            "1 = Weak: Inappropriate pies, 3D effects, tables or text make comparison difficult",
            "2 = Adequate: Representations are understandable with some friction",
            "3 = Strong: Appropriate charts, tables or well-edited prose make the evidence easy to compare",
            "4 = Exceptional: An exceptionally economical choice of form reveals the pattern without distortion; few or no charts can excel"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.4.2",
          "code": "D2",
          "title": "Labels and data legibility",
          "principle": "Data communication",
          "question": "D2 · Labels and data legibility",
          "anchors": [
            "0 = Absent or seriously obstructive: Important values or labels cannot be read or linked to the data",
            "1 = Weak: Small labels, clutter, awkward legends or tiny cells impede reading",
            "2 = Adequate: Values and labels are usable with some local effort",
            "3 = Strong: Direct labels, units and readable tables support effortless interpretation",
            "4 = Exceptional: Complex data remain exceptionally easy to decode, with excellent typographic and spatial handling; count data-label size here, not again under R1"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.4.3",
          "code": "D3",
          "title": "Denominators, periods and scope",
          "principle": "Data communication",
          "question": "D3 · Denominators, periods and scope",
          "anchors": [
            "0 = Absent or seriously obstructive: Readers cannot tell what important figures refer to",
            "1 = Weak: Key numbers lack clear bases, periods or definitions",
            "2 = Adequate: Most important figures have understandable scope with gaps",
            "3 = Strong: Important figures consistently state their bases, periods and useful comparisons",
            "4 = Exceptional: Exceptionally concise framing makes scale, coverage and limits immediately clear without burdening the graphic"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.4.4",
          "code": "D4",
          "title": "Sources and uncertainty communication",
          "principle": "Data communication",
          "question": "D4 · Sources and uncertainty communication",
          "anchors": [
            "0 = Absent or seriously obstructive: Presentation materially obscures the provenance or limits of figures",
            "1 = Weak: Sources and caveats are hard to link to the numbers",
            "2 = Adequate: Sources and relevant caveats are generally findable",
            "3 = Strong: Sources, uncertainty and qualifications sit close to the evidence they explain",
            "4 = Exceptional: Exceptionally clear disclosure helps readers interpret uncertainty at the point of use; this does not independently verify the underlying evidence"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.4.5",
          "code": "D5",
          "title": "Takeaway and explanatory value",
          "principle": "Data communication",
          "question": "D5 · Takeaway and explanatory value",
          "anchors": [
            "0 = Absent or seriously obstructive: Data displays leave a misleading or unintelligible message",
            "1 = Weak: Figures are displayed without a clear takeaway",
            "2 = Adequate: Readers can infer the main message with some effort",
            "3 = Strong: Titles, annotations or nearby prose explain the useful finding",
            "4 = Exceptional: A precise, honest takeaway makes the pattern and its practical meaning immediately apparent"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        }
      ]
    },
    {
      "name": "Accessibility",
      "weight": 15,
      "criteria": [
        {
          "id": "report.5.1",
          "code": "A1",
          "title": "Contrast and non-colour cues",
          "principle": "Accessibility",
          "question": "A1 · Contrast and non-colour cues",
          "anchors": [
            "0 = Absent or seriously obstructive: Critical content depends on unreadable contrast or colour alone",
            "1 = Weak: Repeated low contrast or colour-only meaning creates barriers",
            "2 = Adequate: Mostly usable contrast and redundant cues with local gaps",
            "3 = Strong: Inspected text and data use clear contrast and labels or patterns beyond colour",
            "4 = Exceptional: Exceptionally inclusive visual encoding is verified across the inspected material; distinguish measured contrast from visual estimates"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.5.2",
          "code": "A2",
          "title": "Magnification and zoom usability",
          "principle": "Accessibility",
          "question": "A2 · Magnification and zoom usability",
          "anchors": [
            "0 = Absent or seriously obstructive: Critical content is unusable when magnified",
            "1 = Weak: Magnification exposes fragmented layout or unreadable raster text",
            "2 = Adequate: Sampled pages remain usable when magnified with some panning",
            "3 = Strong: Magnified inspection preserves clear relationships and text quality",
            "4 = Exceptional: Purposeful alternatives or reflow support an unusually usable enlarged reading experience; do not claim reflow from a raster image"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.5.3",
          "code": "A3",
          "title": "Structure and reading order",
          "principle": "Accessibility",
          "question": "A3 · Structure and reading order",
          "anchors": [
            "0 = Absent or seriously obstructive: Verified structure creates a seriously misleading reading order",
            "1 = Weak: Missing or defective structure leaves important content poorly ordered",
            "2 = Adequate: Tags and sampled reading order are broadly useful with gaps",
            "3 = Strong: Logical heading, paragraph and table structure is verified in sampled PDF tags",
            "4 = Exceptional: Exceptional structure and reading order are verified across varied content; a tag flag alone never establishes quality"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.5.4",
          "code": "A4",
          "title": "Image and chart alternatives",
          "principle": "Accessibility",
          "question": "A4 · Image and chart alternatives",
          "anchors": [
            "0 = Absent or seriously obstructive: Essential visual information has no usable verified alternative",
            "1 = Weak: Descriptions are missing, generic or fail to communicate the important content",
            "2 = Adequate: Important images or charts have understandable text alternatives with gaps",
            "3 = Strong: Meaningful descriptions or adjacent textual equivalents communicate the important content",
            "4 = Exceptional: Exceptionally useful descriptions convey purpose, relationships and key data; decorative images may appropriately have no description"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        },
        {
          "id": "report.5.5",
          "code": "A5",
          "title": "Assistive reading usability",
          "principle": "Accessibility",
          "question": "A5 · Assistive reading usability",
          "anchors": [
            "0 = Absent or seriously obstructive: A tested critical assistive-reading barrier prevents use",
            "1 = Weak: Verified assistive checks expose substantial navigation or interpretation problems",
            "2 = Adequate: Available checks support basic use but reveal limitations",
            "3 = Strong: Actual assistive checks demonstrate useful navigation and comprehension",
            "4 = Exceptional: Comprehensive assistive-technology testing with users supports excellent usability; without an actual assistive test mark unassessable, never infer success from appearance"
          ],
          "evidence": "Inspect physical pages and relevant source material. Record visible evidence and its consequence for the reader."
        }
      ]
    }
  ],
  "count": 25,
  "coverage": {
    "minimumPerPrinciple": 4,
    "minimumTotal": 22
  },
  "anchors": [
    "Absent or seriously obstructive",
    "Weak",
    "Adequate",
    "Strong",
    "Exceptional"
  ],
  "scoring": "Each applicable criterion scores 0–4 against execution anchors. Pillar points equal the pillar weight multiplied by the sum of its scores divided by four times the number of assessable criteria. Totals use unrounded contributions. At least four criteria in every pillar and 22 overall must be assessable. Unassessable and genuinely inapplicable criteria are disclosed and excluded from the denominator. A zero requires observed ineffective execution or demonstrated absence. Missing visual coverage or unresolved editorial inconsistency withholds the overall score. Indicative AI-assisted creative judgement.",
  "missing": "An established absence may score zero. Unassessable and genuinely inapplicable criteria carry a reason and are excluded from the denominator. Missing eligible evidence or coverage can withhold the total.",
  "instructions": "Use actual observed physical pages and criterion-specific execution anchors. Describe what typography, composition, sequence, storytelling or data displays accomplish for the reader. Preserve the distinction between absence of supporting evidence and genuinely ineffective execution. Do not infer technical accessibility, organisational impact or unseen material. Count each issue in its relevant category.",
  "limits": "An indicative creative assessment. Judgement depends on the publication, audience and material examined. The review does not establish technical PDF accessibility or verify the impact claimed in the report.",
  "record": {
    "previous": "1.0.0",
    "source": "Versioned visual rubric committed 16 November 2026. Live publication and activation dates are unverified.",
    "change": "Introduced Readability and hierarchy, Storytelling, Visual design, Data communication and Accessibility with criteria-specific anchors.",
    "reason": "Separate execution judgements from checklist-style evidence and support them with physical pages."
  },
  "publication": null,
  "approval": "Historical approval record unverified"
}'::jsonb),
('report','2.0.1','{
  "framework": "report",
  "version": "2.0.1",
  "title": "The Impact Design Review",
  "purpose": "Assess how the designed publication communicates its impact to an intended reader.",
  "categories": [
    {
      "name": "Readability & Copy",
      "weight": 25,
      "criteria": [
        {
          "code": "R1",
          "title": "Clarity and simplicity",
          "question": "R1 · Clarity and simplicity",
          "evidence": "Source wording and rendered body copy; respect necessary technical language for the intended audience.",
          "anchors": [
            "0 = Seriously ineffective: Meaning is obscured",
            "1 = Weak: Jargon or complexity repeatedly obstructs meaning",
            "2 = Adequate or developing: Understandable with avoidable complexity",
            "3 = Genuinely good: Clear, precise language explains necessary complexity",
            "4 = Excellent execution: Exceptionally direct, engaging precision makes demanding ideas effortless"
          ],
          "id": "report.1.1",
          "principle": "Readability & Copy"
        },
        {
          "code": "R2",
          "title": "Sentences and paragraphs",
          "question": "R2 · Sentences and paragraphs",
          "evidence": "Inspect opening, longest passages and typical body pages; quote representative source wording.",
          "anchors": [
            "0 = Seriously ineffective: Sentence and paragraph construction prevents comprehension",
            "1 = Weak: Repeated long sentences or blocks overwhelm readers",
            "2 = Adequate or developing: Usable lengths with local strain",
            "3 = Genuinely good: Well-paced sentences and manageable paragraphs support comprehension",
            "4 = Excellent execution: Exceptionally controlled rhythm explains complexity with ease"
          ],
          "id": "report.1.2",
          "principle": "Readability & Copy"
        },
        {
          "code": "R3",
          "title": "Editing and repetition",
          "question": "R3 · Editing and repetition",
          "evidence": "Compare recurring passages across the report; distinguish useful reinforcement from redundant copy.",
          "anchors": [
            "0 = Seriously ineffective: Redundancy buries the purpose",
            "1 = Weak: Substantial duplication or digression obscures useful material",
            "2 = Adequate or developing: Some avoidable repetition remains",
            "3 = Genuinely good: Purposeful editing removes repetition without losing meaning",
            "4 = Excellent execution: Every passage earns its place; exceptional economy without oversimplifying"
          ],
          "id": "report.1.3",
          "principle": "Readability & Copy"
        },
        {
          "code": "R4",
          "title": "Text density and reading effort",
          "question": "R4 · Text density and reading effort",
          "evidence": "Rendered ordinary-size and enlarged dense and typical pages, text metrics and word load; no automatic penalty for length.",
          "anchors": [
            "0 = Seriously ineffective: Text load makes ordinary reading unusable",
            "1 = Weak: Dense blocks and sustained effort overwhelm the message",
            "2 = Adequate or developing: Readable but demanding passages need relief",
            "3 = Genuinely good: Proportionate copy and breathing space sustain comfortable reading",
            "4 = Excellent execution: Exceptional control of copy load makes demanding sections inviting"
          ],
          "id": "report.1.4",
          "principle": "Readability & Copy"
        },
        {
          "code": "R5",
          "title": "Getting to the point",
          "question": "R5 · Getting to the point",
          "evidence": "Opening and section introductions plus substantive passages; consider what could be cut without losing meaning.",
          "anchors": [
            "0 = Seriously ineffective: Useful meaning is persistently inaccessible",
            "1 = Weak: Long lead-ins or unnecessary copy repeatedly delay the point",
            "2 = Adequate or developing: The point emerges with avoidable effort",
            "3 = Genuinely good: Writing reaches the point promptly and explains just enough",
            "4 = Excellent execution: Unusually economical copy communicates rich meaning immediately"
          ],
          "id": "report.1.5",
          "principle": "Readability & Copy"
        }
      ]
    },
    {
      "name": "Information Hierarchy",
      "weight": 30,
      "criteria": [
        {
          "code": "H1",
          "title": "Main findings first",
          "question": "H1 · Main findings first",
          "evidence": "Cover, opening, summaries and outcome pages; record where achievements and caveats become apparent.",
          "anchors": [
            "0 = Seriously ineffective: Main findings are hidden or confused",
            "1 = Weak: Background dominates and readers hunt for conclusions",
            "2 = Adequate or developing: Findings are findable but compete with background",
            "3 = Genuinely good: Important outcomes and conclusions are immediately prominent",
            "4 = Excellent execution: An exceptional opening reveals meaning, scale and limitations at a glance"
          ],
          "id": "report.2.1",
          "principle": "Information Hierarchy"
        },
        {
          "code": "H2",
          "title": "Logical architecture",
          "question": "H2 · Logical architecture",
          "evidence": "Whole-document sequence and section relationships; distinguish appropriate length from poor organisation.",
          "anchors": [
            "0 = Seriously ineffective: No coherent route through the material",
            "1 = Weak: Disconnected or repetitive sections make readers assemble the logic",
            "2 = Adequate or developing: Broadly logical with awkward joins",
            "3 = Genuinely good: A purposeful sequence moves from purpose to findings and next steps",
            "4 = Excellent execution: Exceptional architecture serves quick and deep reading alike"
          ],
          "id": "report.2.2",
          "principle": "Information Hierarchy"
        },
        {
          "code": "H3",
          "title": "Headings, summaries and emphasis",
          "question": "H3 · Headings, summaries and emphasis",
          "evidence": "Compare specificity and usefulness with important content; do not reward the presence of headings.",
          "anchors": [
            "0 = Seriously ineffective: Emphasis misdirects readers",
            "1 = Weak: Generic headings or competing emphasis obscure meaning",
            "2 = Adequate or developing: Useful signposting with weak prioritisation",
            "3 = Genuinely good: Specific headings and summaries consistently prioritise meaning",
            "4 = Excellent execution: An exceptionally clear hierarchy makes complex material instantly navigable"
          ],
          "id": "report.2.3",
          "principle": "Information Hierarchy"
        },
        {
          "code": "H4",
          "title": "Skimming and navigation",
          "question": "H4 · Skimming and navigation",
          "evidence": "AI-simulated scan for purpose, achievements, difference, challenges and next steps; physical pages and ease required.",
          "anchors": [
            "0 = Seriously ineffective: Essential answers cannot be located",
            "1 = Weak: Laborious searching defeats a useful brief scan",
            "2 = Adequate or developing: A scan finds answers with avoidable effort",
            "3 = Genuinely good: Readers quickly locate answers and return to detail",
            "4 = Excellent execution: An effortless scan reveals the whole account without losing nuance"
          ],
          "id": "report.2.4",
          "principle": "Information Hierarchy"
        },
        {
          "code": "H5",
          "title": "Breaking down complexity",
          "question": "H5 · Breaking down complexity",
          "evidence": "Demanding sections, grouping and chunking; do not score sentence length again here.",
          "anchors": [
            "0 = Seriously ineffective: Organisation makes complex material unusable",
            "1 = Weak: Undifferentiated sections overload readers",
            "2 = Adequate or developing: Manageable groups with some weakly ordered sections",
            "3 = Genuinely good: Intelligent chunks and summaries make complexity understandable",
            "4 = Excellent execution: Exceptional grouping supports both orientation and detailed understanding"
          ],
          "id": "report.2.5",
          "principle": "Information Hierarchy"
        }
      ]
    },
    {
      "name": "Visual Design",
      "weight": 25,
      "criteria": [
        {
          "id": "report.3.1",
          "code": "V1",
          "title": "Composition and spacing",
          "principle": "Visual Design",
          "question": "V1 · Composition and spacing",
          "anchors": [
            "0 = Absent or seriously obstructive: Collisions or composition seriously disrupt the message",
            "1 = Weak: Crowding, arbitrary gaps or poor alignment fragment pages",
            "2 = Adequate: Mostly coherent layout with local imbalance",
            "3 = Strong: Purposeful grids, alignment and whitespace organise demanding material",
            "4 = Exceptional: Exceptionally assured composition and restraint across diverse content; neither empty space nor density is rewarded by itself"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.3.2",
          "code": "V2",
          "title": "Typography and legibility",
          "principle": "Visual Design",
          "question": "V2 · Typography and legibility",
          "anchors": [
            "0 = Absent or seriously obstructive: Type treatment destroys hierarchy or coherence",
            "1 = Weak: Competing fonts, emphases or weak hierarchy feel mechanically assembled",
            "2 = Adequate: A consistent usable type system with limited refinement",
            "3 = Strong: A well-controlled type hierarchy, rhythm and emphasis express the content",
            "4 = Exceptional: Exceptional typographic judgement creates distinctive clarity and character; body-text size, line length and spacing must also be comfortably legible at ordinary page size"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.3.3",
          "code": "V3",
          "title": "Colour, contrast and visual rhythm",
          "principle": "Visual Design",
          "question": "V3 · Colour, contrast and visual rhythm",
          "anchors": [
            "0 = Absent or seriously obstructive: Visual devices create confusion or incoherence",
            "1 = Weak: Repeated templates, boxes or decorative motifs flatten or interrupt the flow",
            "2 = Adequate: Basic coherent branding and some useful variation",
            "3 = Strong: A coherent visual system varies pace intentionally and supports the meaning",
            "4 = Exceptional: Art direction is sustained, distinctive and purposeful across the publication; contrast and non-colour cues must support legibility; matching colours alone never establishes strength"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.3.4",
          "code": "V4",
          "title": "Imagery and graphic execution",
          "principle": "Visual Design",
          "question": "V4 · Imagery and graphic execution",
          "anchors": [
            "0 = Absent or seriously obstructive: Imagery misleads, degrades dignity or prevents understanding",
            "1 = Weak: Arbitrary crops, weak image quality or decorative graphics add little",
            "2 = Adequate: Relevant, respectful imagery or deliberate text-led design is adequately executed",
            "3 = Strong: Selection, cropping, captions and graphics are well resolved and purposeful",
            "4 = Exceptional: Exceptional art direction makes each visual earn its place; an excellent text-only report can meet this anchor"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.3.5",
          "code": "V5",
          "title": "Publication finish",
          "principle": "Visual Design",
          "question": "V5 · Publication finish",
          "anchors": [
            "0 = Absent or seriously obstructive: The publication feels broken or unusable",
            "1 = Weak: Inconsistent detail, clumsy joins or unfinished elements undermine the whole",
            "2 = Adequate: A competent, consistent publication with visible rough edges",
            "3 = Strong: A carefully finished publication integrates content and design well",
            "4 = Exceptional: Outstanding editorial art direction is evident in the details and the whole, proportionate to its purpose and budget"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        }
      ]
    },
    {
      "name": "Storytelling",
      "weight": 10,
      "criteria": [
        {
          "id": "report.4.1",
          "code": "S1",
          "title": "Problem, action and outcomes",
          "principle": "Storytelling",
          "question": "S1 · Problem, action and outcomes",
          "anchors": [
            "0 = Absent or seriously obstructive: No understandable account connects the work to change",
            "1 = Weak: Activities and aspirations substitute for a coherent account of change",
            "2 = Adequate: Problem, action and outcomes are connected with gaps",
            "3 = Strong: Specific context, actions and changes form a clear narrative",
            "4 = Exceptional: An exceptionally precise, proportionate account makes the contribution and its boundaries memorable"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.4.2",
          "code": "S2",
          "title": "Specific human experience",
          "principle": "Storytelling",
          "question": "S2 · Specific human experience",
          "anchors": [
            "0 = Absent or seriously obstructive: Irrelevant or exploitative stories obstruct understanding",
            "1 = Weak: Generic praise or loose quotations substitute for experience",
            "2 = Adequate: Relevant, dignified human examples give some context",
            "3 = Strong: Specific experiences show what changed, for whom and in what context",
            "4 = Exceptional: Economical, authentic experiences illuminate the wider findings without manipulation; appropriate anonymity or non-personal examples are equally valid"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.4.3",
          "code": "S3",
          "title": "Integration of examples and evidence",
          "principle": "Storytelling",
          "question": "S3 · Integration of examples and evidence",
          "anchors": [
            "0 = Absent or seriously obstructive: Examples contradict or replace the main account",
            "1 = Weak: Stories and statistics sit beside each other without an explained connection",
            "2 = Adequate: Examples generally relate to the wider findings",
            "3 = Strong: Examples clearly illuminate a finding and acknowledge their representativeness",
            "4 = Exceptional: Stories and aggregate evidence enrich each other with unusually clear scope and limitations"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.4.4",
          "code": "S4",
          "title": "Candour, setbacks and limits",
          "principle": "Storytelling",
          "question": "S4 · Candour, setbacks and limits",
          "anchors": [
            "0 = Absent or seriously obstructive: A wholly promotional account obscures material setbacks",
            "1 = Weak: Setbacks are vague or detached from lessons",
            "2 = Adequate: Specific weaknesses or limitations are acknowledged",
            "3 = Strong: Candid setbacks, uncertainty and lessons inform the narrative",
            "4 = Exceptional: Unusually clear, balanced reflection explains difficult findings and how they changed decisions without performative negativity"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.4.5",
          "code": "S5",
          "title": "Narrative progression and next steps",
          "principle": "Storytelling",
          "question": "S5 · Narrative progression and next steps",
          "anchors": [
            "0 = Absent or seriously obstructive: The sequence has no understandable direction or ending",
            "1 = Weak: Disconnected sections and late stories make the reader assemble the arc",
            "2 = Adequate: A coherent progression reaches a useful conclusion",
            "3 = Strong: The narrative builds naturally from context to findings, limits and specific next steps",
            "4 = Exceptional: Exceptional narrative control sustains understanding and closes with memorable, proportionate next steps"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        }
      ]
    },
    {
      "name": "Data Presentation",
      "weight": 10,
      "criteria": [
        {
          "id": "report.5.1",
          "code": "D1",
          "title": "Choice of representation",
          "principle": "Data Presentation",
          "question": "D1 · Choice of representation",
          "anchors": [
            "0 = Absent or seriously obstructive: Evidence is represented in a materially confusing way",
            "1 = Weak: Inappropriate pies, 3D effects, tables or text make comparison difficult",
            "2 = Adequate: Representations are understandable with some friction",
            "3 = Strong: Appropriate charts, tables or well-edited prose make the evidence easy to compare",
            "4 = Exceptional: An exceptionally economical choice of form reveals the pattern without distortion; few or no charts can excel"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.5.2",
          "code": "D2",
          "title": "Labels and data legibility",
          "principle": "Data Presentation",
          "question": "D2 · Labels and data legibility",
          "anchors": [
            "0 = Absent or seriously obstructive: Important values or labels cannot be read or linked to the data",
            "1 = Weak: Small labels, clutter, awkward legends or tiny cells impede reading",
            "2 = Adequate: Values and labels are usable with some local effort",
            "3 = Strong: Direct labels, units and readable tables support effortless interpretation",
            "4 = Exceptional: Complex data remain exceptionally easy to decode, with excellent typographic and spatial handling; count data-label size here, not again under general typography"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.5.3",
          "code": "D3",
          "title": "Denominators, periods and scope",
          "principle": "Data Presentation",
          "question": "D3 · Denominators, periods and scope",
          "anchors": [
            "0 = Absent or seriously obstructive: Readers cannot tell what important figures refer to",
            "1 = Weak: Key numbers lack clear bases, periods or definitions",
            "2 = Adequate: Most important figures have understandable scope with gaps",
            "3 = Strong: Important figures consistently state their bases, periods and useful comparisons",
            "4 = Exceptional: Exceptionally concise framing makes scale, coverage and limits immediately clear without burdening the graphic"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.5.4",
          "code": "D4",
          "title": "Sources and uncertainty communication",
          "principle": "Data Presentation",
          "question": "D4 · Sources and uncertainty communication",
          "anchors": [
            "0 = Absent or seriously obstructive: Presentation materially obscures the provenance or limits of figures",
            "1 = Weak: Sources and caveats are hard to link to the numbers",
            "2 = Adequate: Sources and relevant caveats are generally findable",
            "3 = Strong: Sources, uncertainty and qualifications sit close to the evidence they explain",
            "4 = Exceptional: Exceptionally clear disclosure helps readers interpret uncertainty at the point of use; this does not independently verify the underlying evidence"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.5.5",
          "code": "D5",
          "title": "Takeaway and explanatory value",
          "principle": "Data Presentation",
          "question": "D5 · Takeaway and explanatory value",
          "anchors": [
            "0 = Absent or seriously obstructive: Data displays leave a misleading or unintelligible message",
            "1 = Weak: Figures are displayed without a clear takeaway",
            "2 = Adequate: Readers can infer the main message with some effort",
            "3 = Strong: Titles, annotations or nearby prose explain the useful finding",
            "4 = Exceptional: A precise, honest takeaway makes the pattern and its practical meaning immediately apparent"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        }
      ]
    }
  ],
  "count": 25,
  "coverage": {
    "minimumPerPrinciple": 4,
    "minimumTotal": 22
  },
  "anchors": [
    "Seriously ineffective",
    "Weak",
    "Adequate or developing",
    "Genuinely good",
    "Excellent execution"
  ],
  "scoring": "Each applicable criterion scores 0–4 against execution anchors. Pillar points equal the pillar weight multiplied by the sum of its scores divided by four times the number of assessable criteria. Totals use unrounded contributions. At least four criteria in every pillar and 22 overall must be assessable. Unassessable and genuinely inapplicable criteria are disclosed and excluded from the denominator. A zero requires observed ineffective execution or demonstrated absence. Missing visual coverage or unresolved editorial inconsistency withholds the overall score. Indicative AI-assisted creative judgement.",
  "missing": "An established absence may score zero. Unassessable and genuinely inapplicable criteria carry a reason and are excluded from the denominator. Missing eligible evidence or coverage can withhold the total.",
  "instructions": "Use actual observed physical pages and criterion-specific execution anchors. Describe what typography, composition, sequence, storytelling or data displays accomplish for the reader. Preserve the distinction between absence of supporting evidence and genuinely ineffective execution. Do not infer technical accessibility, organisational impact or unseen material. Count each issue in its relevant category.",
  "limits": "An indicative creative assessment. Judgement depends on the publication, audience and material examined. The review does not establish technical PDF accessibility or verify the impact claimed in the report.",
  "record": {
    "previous": "2.0.0",
    "source": "Revised methodology documented in the November 2026 calibration archive. Live publication and activation dates are unverified.",
    "change": "Reorganised the five design categories, moved readability and hierarchy apart and revised weights and anchors.",
    "reason": "Give practical reader effort and information structure explicit roles and avoid double counting."
  },
  "publication": null,
  "approval": "Historical approval record unverified"
}'::jsonb),
('report','2.1.0','{
  "framework": "report",
  "version": "2.1.0",
  "title": "The Impact Design Review",
  "purpose": "Assess how the designed publication communicates its impact to an intended reader.",
  "categories": [
    {
      "name": "Readability & Copy",
      "weight": 25,
      "criteria": [
        {
          "code": "R1",
          "title": "Clarity and simplicity",
          "question": "R1 · Clarity and simplicity",
          "evidence": "Source wording and rendered body copy; respect necessary technical language for the intended audience.",
          "anchors": [
            "0 = Seriously ineffective: Meaning is obscured",
            "1 = Weak: Jargon or complexity repeatedly obstructs meaning",
            "2 = Adequate or developing: Understandable with avoidable complexity",
            "3 = Genuinely good: Clear, precise language explains necessary complexity",
            "4 = Excellent execution: Exceptionally direct, engaging precision makes demanding ideas effortless"
          ],
          "id": "report.1.1",
          "principle": "Readability & Copy"
        },
        {
          "code": "R2",
          "title": "Sentences and paragraphs",
          "question": "R2 · Sentences and paragraphs",
          "evidence": "Inspect opening, longest passages and typical body pages; quote representative source wording.",
          "anchors": [
            "0 = Seriously ineffective: Sentence and paragraph construction prevents comprehension",
            "1 = Weak: Repeated long sentences or blocks overwhelm readers",
            "2 = Adequate or developing: Usable lengths with local strain",
            "3 = Genuinely good: Well-paced sentences and manageable paragraphs support comprehension",
            "4 = Excellent execution: Exceptionally controlled rhythm explains complexity with ease"
          ],
          "id": "report.1.2",
          "principle": "Readability & Copy"
        },
        {
          "code": "R3",
          "title": "Editing and repetition",
          "question": "R3 · Editing and repetition",
          "evidence": "Compare recurring passages across the report; distinguish useful reinforcement from redundant copy.",
          "anchors": [
            "0 = Seriously ineffective: Redundancy buries the purpose",
            "1 = Weak: Substantial duplication or digression obscures useful material",
            "2 = Adequate or developing: Some avoidable repetition remains",
            "3 = Genuinely good: Purposeful editing removes repetition without losing meaning",
            "4 = Excellent execution: Every passage earns its place; exceptional economy without oversimplifying"
          ],
          "id": "report.1.3",
          "principle": "Readability & Copy"
        },
        {
          "code": "R4",
          "title": "Text density and reading effort",
          "question": "R4 · Text density and reading effort",
          "evidence": "Rendered ordinary-size and enlarged dense and typical pages, text metrics and word load; no automatic penalty for length.",
          "anchors": [
            "0 = Seriously ineffective: Text load makes ordinary reading unusable",
            "1 = Weak: Dense blocks and sustained effort overwhelm the message",
            "2 = Adequate or developing: Readable but demanding passages need relief",
            "3 = Genuinely good: Proportionate copy and breathing space sustain comfortable reading",
            "4 = Excellent execution: Exceptional control of copy load makes demanding sections inviting"
          ],
          "id": "report.1.4",
          "principle": "Readability & Copy"
        },
        {
          "code": "R5",
          "title": "Getting to the point",
          "question": "R5 · Getting to the point",
          "evidence": "Opening and section introductions plus substantive passages; consider what could be cut without losing meaning.",
          "anchors": [
            "0 = Seriously ineffective: Useful meaning is persistently inaccessible",
            "1 = Weak: Long lead-ins or unnecessary copy repeatedly delay the point",
            "2 = Adequate or developing: The point emerges with avoidable effort",
            "3 = Genuinely good: Writing reaches the point promptly and explains just enough",
            "4 = Excellent execution: Unusually economical copy communicates rich meaning immediately"
          ],
          "id": "report.1.5",
          "principle": "Readability & Copy"
        }
      ]
    },
    {
      "name": "Information Hierarchy",
      "weight": 30,
      "criteria": [
        {
          "code": "H1",
          "title": "Main findings first",
          "question": "H1 · Main findings first",
          "evidence": "Cover, opening, summaries and outcome pages; record where achievements and caveats become apparent.",
          "anchors": [
            "0 = Seriously ineffective: Main findings are hidden or confused",
            "1 = Weak: Background dominates and readers hunt for conclusions",
            "2 = Adequate or developing: Findings are findable but compete with background",
            "3 = Genuinely good: Important outcomes and conclusions are immediately prominent",
            "4 = Excellent execution: An exceptional opening reveals meaning, scale and limitations at a glance"
          ],
          "id": "report.2.1",
          "principle": "Information Hierarchy"
        },
        {
          "code": "H2",
          "title": "Logical architecture",
          "question": "H2 · Logical architecture",
          "evidence": "Whole-document sequence and section relationships; distinguish appropriate length from poor organisation.",
          "anchors": [
            "0 = Seriously ineffective: No coherent route through the material",
            "1 = Weak: Disconnected or repetitive sections make readers assemble the logic",
            "2 = Adequate or developing: Broadly logical with awkward joins",
            "3 = Genuinely good: A purposeful sequence moves from purpose to findings and next steps",
            "4 = Excellent execution: Exceptional architecture serves quick and deep reading alike"
          ],
          "id": "report.2.2",
          "principle": "Information Hierarchy"
        },
        {
          "code": "H3",
          "title": "Headings, summaries and emphasis",
          "question": "H3 · Headings, summaries and emphasis",
          "evidence": "Compare specificity and usefulness with important content; do not reward the presence of headings.",
          "anchors": [
            "0 = Seriously ineffective: Emphasis misdirects readers",
            "1 = Weak: Generic headings or competing emphasis obscure meaning",
            "2 = Adequate or developing: Useful signposting with weak prioritisation",
            "3 = Genuinely good: Specific headings and summaries consistently prioritise meaning",
            "4 = Excellent execution: An exceptionally clear hierarchy makes complex material instantly navigable"
          ],
          "id": "report.2.3",
          "principle": "Information Hierarchy"
        },
        {
          "code": "H4",
          "title": "Skimming and navigation",
          "question": "H4 · Skimming and navigation",
          "evidence": "AI-simulated scan for purpose, achievements, difference, challenges and next steps; physical pages and ease required.",
          "anchors": [
            "0 = Seriously ineffective: Essential answers cannot be located",
            "1 = Weak: Laborious searching defeats a useful brief scan",
            "2 = Adequate or developing: A scan finds answers with avoidable effort",
            "3 = Genuinely good: Readers quickly locate answers and return to detail",
            "4 = Excellent execution: An effortless scan reveals the whole account without losing nuance"
          ],
          "id": "report.2.4",
          "principle": "Information Hierarchy"
        },
        {
          "code": "H5",
          "title": "Breaking down complexity",
          "question": "H5 · Breaking down complexity",
          "evidence": "Demanding sections, grouping and chunking; do not score sentence length again here.",
          "anchors": [
            "0 = Seriously ineffective: Organisation makes complex material unusable",
            "1 = Weak: Undifferentiated sections overload readers",
            "2 = Adequate or developing: Manageable groups with some weakly ordered sections",
            "3 = Genuinely good: Intelligent chunks and summaries make complexity understandable",
            "4 = Excellent execution: Exceptional grouping supports both orientation and detailed understanding"
          ],
          "id": "report.2.5",
          "principle": "Information Hierarchy"
        }
      ]
    },
    {
      "name": "Visual Design",
      "weight": 25,
      "criteria": [
        {
          "id": "report.3.1",
          "code": "V1",
          "title": "Composition and spacing",
          "principle": "Visual Design",
          "question": "V1 · Composition and spacing",
          "anchors": [
            "0 = Absent or seriously obstructive: Collisions or composition seriously disrupt the message",
            "1 = Weak: Crowding, arbitrary gaps or poor alignment fragment pages",
            "2 = Adequate: Mostly coherent layout with local imbalance",
            "3 = Strong: Purposeful grids, alignment and whitespace organise demanding material",
            "4 = Exceptional: Exceptionally assured composition and restraint across diverse content; neither empty space nor density is rewarded by itself"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.3.2",
          "code": "V2",
          "title": "Typography and legibility",
          "principle": "Visual Design",
          "question": "V2 · Typography and legibility",
          "anchors": [
            "0 = Absent or seriously obstructive: Type treatment destroys hierarchy or coherence",
            "1 = Weak: Competing fonts, emphases or weak hierarchy feel mechanically assembled",
            "2 = Adequate: A consistent usable type system with limited refinement",
            "3 = Strong: A well-controlled type hierarchy, rhythm and emphasis express the content",
            "4 = Exceptional: Exceptional typographic judgement creates distinctive clarity and character; body-text size, line length and spacing must also be comfortably legible at ordinary page size"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.3.3",
          "code": "V3",
          "title": "Colour, contrast and visual rhythm",
          "principle": "Visual Design",
          "question": "V3 · Colour, contrast and visual rhythm",
          "anchors": [
            "0 = Absent or seriously obstructive: Visual devices create confusion or incoherence",
            "1 = Weak: Repeated templates, boxes or decorative motifs flatten or interrupt the flow",
            "2 = Adequate: Basic coherent branding and some useful variation",
            "3 = Strong: A coherent visual system varies pace intentionally and supports the meaning",
            "4 = Exceptional: Art direction is sustained, distinctive and purposeful across the publication; contrast and non-colour cues must support legibility; matching colours alone never establishes strength"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.3.4",
          "code": "V4",
          "title": "Imagery and graphic execution",
          "principle": "Visual Design",
          "question": "V4 · Imagery and graphic execution",
          "anchors": [
            "0 = Absent or seriously obstructive: Imagery misleads, degrades dignity or prevents understanding",
            "1 = Weak: Arbitrary crops, weak image quality or decorative graphics add little",
            "2 = Adequate: Relevant, respectful imagery or deliberate text-led design is adequately executed",
            "3 = Strong: Selection, cropping, captions and graphics are well resolved and purposeful",
            "4 = Exceptional: Exceptional art direction makes each visual earn its place; an excellent text-only report can meet this anchor"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.3.5",
          "code": "V5",
          "title": "Publication finish",
          "principle": "Visual Design",
          "question": "V5 · Publication finish",
          "anchors": [
            "0 = Absent or seriously obstructive: The publication feels broken or unusable",
            "1 = Weak: Inconsistent detail, clumsy joins or unfinished elements undermine the whole",
            "2 = Adequate: A competent, consistent publication with visible rough edges",
            "3 = Strong: A carefully finished publication integrates content and design well",
            "4 = Exceptional: Outstanding editorial art direction is evident in the details and the whole, proportionate to its purpose and budget"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        }
      ]
    },
    {
      "name": "Storytelling",
      "weight": 10,
      "criteria": [
        {
          "id": "report.4.1",
          "code": "S1",
          "title": "Problem, action and outcomes",
          "principle": "Storytelling",
          "question": "S1 · Problem, action and outcomes",
          "anchors": [
            "0 = Absent or seriously obstructive: No understandable account connects the work to change",
            "1 = Weak: Activities and aspirations substitute for a coherent account of change",
            "2 = Adequate: Problem, action and outcomes are connected with gaps",
            "3 = Strong: Specific context, actions and changes form a clear narrative",
            "4 = Exceptional: An exceptionally precise, proportionate account makes the contribution and its boundaries memorable"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.4.2",
          "code": "S2",
          "title": "Specific human experience",
          "principle": "Storytelling",
          "question": "S2 · Specific human experience",
          "anchors": [
            "0 = Absent or seriously obstructive: Irrelevant or exploitative stories obstruct understanding",
            "1 = Weak: Generic praise or loose quotations substitute for experience",
            "2 = Adequate: Relevant, dignified human examples give some context",
            "3 = Strong: Specific experiences show what changed, for whom and in what context",
            "4 = Exceptional: Economical, authentic experiences illuminate the wider findings without manipulation; appropriate anonymity or non-personal examples are equally valid"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.4.3",
          "code": "S3",
          "title": "Integration of examples and evidence",
          "principle": "Storytelling",
          "question": "S3 · Integration of examples and evidence",
          "anchors": [
            "0 = Absent or seriously obstructive: Examples contradict or replace the main account",
            "1 = Weak: Stories and statistics sit beside each other without an explained connection",
            "2 = Adequate: Examples generally relate to the wider findings",
            "3 = Strong: Examples clearly illuminate a finding and acknowledge their representativeness",
            "4 = Exceptional: Stories and aggregate evidence enrich each other with unusually clear scope and limitations"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.4.4",
          "code": "S4",
          "title": "Candour, setbacks and limits",
          "principle": "Storytelling",
          "question": "S4 · Candour, setbacks and limits",
          "anchors": [
            "0 = Absent or seriously obstructive: A wholly promotional account obscures material setbacks",
            "1 = Weak: Setbacks are vague or detached from lessons",
            "2 = Adequate: Specific weaknesses or limitations are acknowledged",
            "3 = Strong: Candid setbacks, uncertainty and lessons inform the narrative",
            "4 = Exceptional: Unusually clear, balanced reflection explains difficult findings and how they changed decisions without performative negativity"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.4.5",
          "code": "S5",
          "title": "Narrative progression and next steps",
          "principle": "Storytelling",
          "question": "S5 · Narrative progression and next steps",
          "anchors": [
            "0 = Absent or seriously obstructive: The sequence has no understandable direction or ending",
            "1 = Weak: Disconnected sections and late stories make the reader assemble the arc",
            "2 = Adequate: A coherent progression reaches a useful conclusion",
            "3 = Strong: The narrative builds naturally from context to findings, limits and specific next steps",
            "4 = Exceptional: Exceptional narrative control sustains understanding and closes with memorable, proportionate next steps"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        }
      ]
    },
    {
      "name": "Data Presentation",
      "weight": 10,
      "criteria": [
        {
          "id": "report.5.1",
          "code": "D1",
          "title": "Choice of representation",
          "principle": "Data Presentation",
          "question": "D1 · Choice of representation",
          "anchors": [
            "0 = Absent or seriously obstructive: Evidence is represented in a materially confusing way",
            "1 = Weak: Inappropriate pies, 3D effects, tables or text make comparison difficult",
            "2 = Adequate: Representations are understandable with some friction",
            "3 = Strong: Appropriate charts, tables or well-edited prose make the evidence easy to compare",
            "4 = Exceptional: An exceptionally economical choice of form reveals the pattern without distortion; few or no charts can excel"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.5.2",
          "code": "D2",
          "title": "Labels and data legibility",
          "principle": "Data Presentation",
          "question": "D2 · Labels and data legibility",
          "anchors": [
            "0 = Absent or seriously obstructive: Important values or labels cannot be read or linked to the data",
            "1 = Weak: Small labels, clutter, awkward legends or tiny cells impede reading",
            "2 = Adequate: Values and labels are usable with some local effort",
            "3 = Strong: Direct labels, units and readable tables support effortless interpretation",
            "4 = Exceptional: Complex data remain exceptionally easy to decode, with excellent typographic and spatial handling; count data-label size here, not again under general typography"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.5.3",
          "code": "D3",
          "title": "Denominators, periods and scope",
          "principle": "Data Presentation",
          "question": "D3 · Denominators, periods and scope",
          "anchors": [
            "0 = Absent or seriously obstructive: Readers cannot tell what important figures refer to",
            "1 = Weak: Key numbers lack clear bases, periods or definitions",
            "2 = Adequate: Most important figures have understandable scope with gaps",
            "3 = Strong: Important figures consistently state their bases, periods and useful comparisons",
            "4 = Exceptional: Exceptionally concise framing makes scale, coverage and limits immediately clear without burdening the graphic"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.5.4",
          "code": "D4",
          "title": "Sources and uncertainty communication",
          "principle": "Data Presentation",
          "question": "D4 · Sources and uncertainty communication",
          "anchors": [
            "0 = Absent or seriously obstructive: Presentation materially obscures the provenance or limits of figures",
            "1 = Weak: Sources and caveats are hard to link to the numbers",
            "2 = Adequate: Sources and relevant caveats are generally findable",
            "3 = Strong: Sources, uncertainty and qualifications sit close to the evidence they explain",
            "4 = Exceptional: Exceptionally clear disclosure helps readers interpret uncertainty at the point of use; this does not independently verify the underlying evidence"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.5.5",
          "code": "D5",
          "title": "Takeaway and explanatory value",
          "principle": "Data Presentation",
          "question": "D5 · Takeaway and explanatory value",
          "anchors": [
            "0 = Absent or seriously obstructive: Data displays leave a misleading or unintelligible message",
            "1 = Weak: Figures are displayed without a clear takeaway",
            "2 = Adequate: Readers can infer the main message with some effort",
            "3 = Strong: Titles, annotations or nearby prose explain the useful finding",
            "4 = Exceptional: A precise, honest takeaway makes the pattern and its practical meaning immediately apparent"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        }
      ]
    }
  ],
  "count": 25,
  "coverage": {
    "minimumPerPrinciple": 4,
    "minimumTotal": 22
  },
  "anchors": [
    "Seriously ineffective",
    "Weak",
    "Adequate or developing",
    "Genuinely good",
    "Excellent execution"
  ],
  "scoring": "Each applicable criterion scores 0–4 against execution anchors. Pillar points equal the pillar weight multiplied by the sum of its scores divided by four times the number of assessable criteria. Totals use unrounded contributions. At least four criteria in every pillar and 22 overall must be assessable. Unassessable and genuinely inapplicable criteria are disclosed and excluded from the denominator. A zero requires observed ineffective execution or demonstrated absence. Missing visual coverage or unresolved editorial inconsistency withholds the overall score. Indicative AI-assisted creative judgement.",
  "missing": "An established absence may score zero. Unassessable and genuinely inapplicable criteria carry a reason and are excluded from the denominator. Missing eligible evidence or coverage can withhold the total.",
  "instructions": "Use actual observed physical pages and criterion-specific execution anchors. Describe what typography, composition, sequence, storytelling or data displays accomplish for the reader. Preserve the distinction between absence of supporting evidence and genuinely ineffective execution. Do not infer technical accessibility, organisational impact or unseen material. Count each issue in its relevant category.",
  "limits": "An indicative creative assessment. Judgement depends on the publication, audience and material examined. The review does not establish technical PDF accessibility or verify the impact claimed in the report.",
  "record": {
    "previous": "2.0.1",
    "source": "17 November 2026 art-direction release record and saved live runs. Exact activation time is unverified.",
    "change": "Retained the five revised categories and weights. The recorded release added independent editorial consistency and numeric publication checks.",
    "reason": "Make scores conditional on defensible evidence and editorial consistency."
  },
  "publication": null,
  "approval": "Historical approval record unverified"
}'::jsonb),
('report','2.2.0','{
  "framework": "report",
  "version": "2.2.0",
  "title": "The Impact Design Review",
  "purpose": "Assess how the designed publication communicates its impact to an intended reader.",
  "categories": [
    {
      "name": "Readability & Copy",
      "weight": 17.5,
      "criteria": [
        {
          "code": "R1",
          "title": "Clarity and simplicity",
          "question": "R1 · Clarity and simplicity",
          "evidence": "Source wording and rendered body copy; respect necessary technical language for the intended audience.",
          "anchors": [
            "0 = Seriously ineffective: Meaning is obscured",
            "1 = Weak: Jargon or complexity repeatedly obstructs meaning",
            "2 = Adequate or developing: Understandable with avoidable complexity",
            "3 = Genuinely good: Clear, precise language explains necessary complexity",
            "4 = Excellent execution: Exceptionally direct, engaging precision makes demanding ideas effortless"
          ],
          "id": "report.1.1",
          "principle": "Readability & Copy"
        },
        {
          "code": "R2",
          "title": "Sentences and paragraphs",
          "question": "R2 · Sentences and paragraphs",
          "evidence": "Inspect opening, longest passages and typical body pages; quote representative source wording.",
          "anchors": [
            "0 = Seriously ineffective: Sentence and paragraph construction prevents comprehension",
            "1 = Weak: Repeated long sentences or blocks overwhelm readers",
            "2 = Adequate or developing: Usable lengths with local strain",
            "3 = Genuinely good: Well-paced sentences and manageable paragraphs support comprehension",
            "4 = Excellent execution: Exceptionally controlled rhythm explains complexity with ease"
          ],
          "id": "report.1.2",
          "principle": "Readability & Copy"
        },
        {
          "code": "R3",
          "title": "Editing and repetition",
          "question": "R3 · Editing and repetition",
          "evidence": "Compare recurring passages across the report; distinguish useful reinforcement from redundant copy.",
          "anchors": [
            "0 = Seriously ineffective: Redundancy buries the purpose",
            "1 = Weak: Substantial duplication or digression obscures useful material",
            "2 = Adequate or developing: Some avoidable repetition remains",
            "3 = Genuinely good: Purposeful editing removes repetition without losing meaning",
            "4 = Excellent execution: Every passage earns its place; exceptional economy without oversimplifying"
          ],
          "id": "report.1.3",
          "principle": "Readability & Copy"
        },
        {
          "code": "R4",
          "title": "Text density and reading effort",
          "question": "R4 · Text density and reading effort",
          "evidence": "Rendered ordinary-size and enlarged dense and typical pages, text metrics and word load; no automatic penalty for length.",
          "anchors": [
            "0 = Seriously ineffective: Text load makes ordinary reading unusable",
            "1 = Weak: Dense blocks and sustained effort overwhelm the message",
            "2 = Adequate or developing: Readable but demanding passages need relief",
            "3 = Genuinely good: Proportionate copy and breathing space sustain comfortable reading",
            "4 = Excellent execution: Exceptional control of copy load makes demanding sections inviting"
          ],
          "id": "report.1.4",
          "principle": "Readability & Copy"
        },
        {
          "code": "R5",
          "title": "Getting to the point",
          "question": "R5 · Getting to the point",
          "evidence": "Opening and section introductions plus substantive passages; consider what could be cut without losing meaning.",
          "anchors": [
            "0 = Seriously ineffective: Useful meaning is persistently inaccessible",
            "1 = Weak: Long lead-ins or unnecessary copy repeatedly delay the point",
            "2 = Adequate or developing: The point emerges with avoidable effort",
            "3 = Genuinely good: Writing reaches the point promptly and explains just enough",
            "4 = Excellent execution: Unusually economical copy communicates rich meaning immediately"
          ],
          "id": "report.1.5",
          "principle": "Readability & Copy"
        }
      ]
    },
    {
      "name": "Information Hierarchy",
      "weight": 17.5,
      "criteria": [
        {
          "code": "H1",
          "title": "Main findings first",
          "question": "H1 · Main findings first",
          "evidence": "Cover, opening, summaries and outcome pages; record where achievements and caveats become apparent.",
          "anchors": [
            "0 = Seriously ineffective: Main findings are hidden or confused",
            "1 = Weak: Background dominates and readers hunt for conclusions",
            "2 = Adequate or developing: Findings are findable but compete with background",
            "3 = Genuinely good: Important outcomes and conclusions are immediately prominent",
            "4 = Excellent execution: An exceptional opening reveals meaning, scale and limitations at a glance"
          ],
          "id": "report.2.1",
          "principle": "Information Hierarchy"
        },
        {
          "code": "H2",
          "title": "Logical architecture",
          "question": "H2 · Logical architecture",
          "evidence": "Whole-document sequence and section relationships; distinguish appropriate length from poor organisation.",
          "anchors": [
            "0 = Seriously ineffective: No coherent route through the material",
            "1 = Weak: Disconnected or repetitive sections make readers assemble the logic",
            "2 = Adequate or developing: Broadly logical with awkward joins",
            "3 = Genuinely good: A purposeful sequence moves from purpose to findings and next steps",
            "4 = Excellent execution: Exceptional architecture serves quick and deep reading alike"
          ],
          "id": "report.2.2",
          "principle": "Information Hierarchy"
        },
        {
          "code": "H3",
          "title": "Headings, summaries and emphasis",
          "question": "H3 · Headings, summaries and emphasis",
          "evidence": "Compare specificity and usefulness with important content; do not reward the presence of headings.",
          "anchors": [
            "0 = Seriously ineffective: Emphasis misdirects readers",
            "1 = Weak: Generic headings or competing emphasis obscure meaning",
            "2 = Adequate or developing: Useful signposting with weak prioritisation",
            "3 = Genuinely good: Specific headings and summaries consistently prioritise meaning",
            "4 = Excellent execution: An exceptionally clear hierarchy makes complex material instantly navigable"
          ],
          "id": "report.2.3",
          "principle": "Information Hierarchy"
        },
        {
          "code": "H4",
          "title": "Skimming and navigation",
          "question": "H4 · Skimming and navigation",
          "evidence": "AI-simulated scan for purpose, achievements, difference, challenges and next steps; physical pages and ease required.",
          "anchors": [
            "0 = Seriously ineffective: Essential answers cannot be located",
            "1 = Weak: Laborious searching defeats a useful brief scan",
            "2 = Adequate or developing: A scan finds answers with avoidable effort",
            "3 = Genuinely good: Readers quickly locate answers and return to detail",
            "4 = Excellent execution: An effortless scan reveals the whole account without losing nuance"
          ],
          "id": "report.2.4",
          "principle": "Information Hierarchy"
        },
        {
          "code": "H5",
          "title": "Breaking down complexity",
          "question": "H5 · Breaking down complexity",
          "evidence": "Demanding sections, grouping and chunking; do not score sentence length again here.",
          "anchors": [
            "0 = Seriously ineffective: Organisation makes complex material unusable",
            "1 = Weak: Undifferentiated sections overload readers",
            "2 = Adequate or developing: Manageable groups with some weakly ordered sections",
            "3 = Genuinely good: Intelligent chunks and summaries make complexity understandable",
            "4 = Excellent execution: Exceptional grouping supports both orientation and detailed understanding"
          ],
          "id": "report.2.5",
          "principle": "Information Hierarchy"
        }
      ]
    },
    {
      "name": "Visual Design",
      "weight": 30,
      "criteria": [
        {
          "id": "report.3.1",
          "code": "V1",
          "title": "Composition and spacing",
          "principle": "Visual Design",
          "question": "V1 · Composition and spacing",
          "anchors": [
            "0 = Absent or seriously obstructive: Collisions or composition seriously disrupt the message",
            "1 = Weak: Crowding, arbitrary gaps or poor alignment fragment pages",
            "2 = Adequate: Mostly coherent layout with local imbalance",
            "3 = Strong: Purposeful grids, alignment and whitespace organise demanding material",
            "4 = Exceptional: Exceptionally assured composition and restraint across diverse content; neither empty space nor density is rewarded by itself"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.3.2",
          "code": "V2",
          "title": "Typography and legibility",
          "principle": "Visual Design",
          "question": "V2 · Typography and legibility",
          "anchors": [
            "0 = Absent or seriously obstructive: Type treatment destroys hierarchy or coherence",
            "1 = Weak: Competing fonts, emphases or weak hierarchy feel mechanically assembled",
            "2 = Adequate: A consistent usable type system with limited refinement",
            "3 = Strong: A well-controlled type hierarchy, rhythm and emphasis express the content",
            "4 = Exceptional: Exceptional typographic judgement creates distinctive clarity and character; body-text size, line length and spacing must also be comfortably legible at ordinary page size"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.3.3",
          "code": "V3",
          "title": "Colour, contrast and visual rhythm",
          "principle": "Visual Design",
          "question": "V3 · Colour, contrast and visual rhythm",
          "anchors": [
            "0 = Absent or seriously obstructive: Visual devices create confusion or incoherence",
            "1 = Weak: Repeated templates, boxes or decorative motifs flatten or interrupt the flow",
            "2 = Adequate: Basic coherent branding and some useful variation",
            "3 = Strong: A coherent visual system varies pace intentionally and supports the meaning",
            "4 = Exceptional: Art direction is sustained, distinctive and purposeful across the publication; contrast and non-colour cues must support legibility; matching colours alone never establishes strength"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.3.4",
          "code": "V4",
          "title": "Imagery and graphic execution",
          "principle": "Visual Design",
          "question": "V4 · Imagery and graphic execution",
          "anchors": [
            "0 = Absent or seriously obstructive: Imagery misleads, degrades dignity or prevents understanding",
            "1 = Weak: Arbitrary crops, weak image quality or decorative graphics add little",
            "2 = Adequate: Relevant, respectful imagery or deliberate text-led design is adequately executed",
            "3 = Strong: Selection, cropping, captions and graphics are well resolved and purposeful",
            "4 = Exceptional: Exceptional art direction makes each visual earn its place; an excellent text-only report can meet this anchor"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.3.5",
          "code": "V5",
          "title": "Publication finish",
          "principle": "Visual Design",
          "question": "V5 · Publication finish",
          "anchors": [
            "0 = Absent or seriously obstructive: The publication feels broken or unusable",
            "1 = Weak: Inconsistent detail, clumsy joins or unfinished elements undermine the whole",
            "2 = Adequate: A competent, consistent publication with visible rough edges",
            "3 = Strong: A carefully finished publication integrates content and design well",
            "4 = Exceptional: Outstanding editorial art direction is evident in the details and the whole, proportionate to its purpose and budget"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        }
      ]
    },
    {
      "name": "Storytelling",
      "weight": 17.5,
      "criteria": [
        {
          "id": "report.4.1",
          "code": "S1",
          "title": "Problem, action and outcomes",
          "principle": "Storytelling",
          "question": "S1 · Problem, action and outcomes",
          "anchors": [
            "0 = Absent or seriously obstructive: No understandable account connects the work to change",
            "1 = Weak: Activities and aspirations substitute for a coherent account of change",
            "2 = Adequate: Problem, action and outcomes are connected with gaps",
            "3 = Strong: Specific context, actions and changes form a clear narrative",
            "4 = Exceptional: An exceptionally precise, proportionate account makes the contribution and its boundaries memorable"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.4.2",
          "code": "S2",
          "title": "Specific human experience",
          "principle": "Storytelling",
          "question": "S2 · Specific human experience",
          "anchors": [
            "0 = Absent or seriously obstructive: Irrelevant or exploitative stories obstruct understanding",
            "1 = Weak: Generic praise or loose quotations substitute for experience",
            "2 = Adequate: Relevant, dignified human examples give some context",
            "3 = Strong: Specific experiences show what changed, for whom and in what context",
            "4 = Exceptional: Economical, authentic experiences illuminate the wider findings without manipulation; appropriate anonymity or non-personal examples are equally valid"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.4.3",
          "code": "S3",
          "title": "Integration of examples and evidence",
          "principle": "Storytelling",
          "question": "S3 · Integration of examples and evidence",
          "anchors": [
            "0 = Absent or seriously obstructive: Examples contradict or replace the main account",
            "1 = Weak: Stories and statistics sit beside each other without an explained connection",
            "2 = Adequate: Examples generally relate to the wider findings",
            "3 = Strong: Examples clearly illuminate a finding and acknowledge their representativeness",
            "4 = Exceptional: Stories and aggregate evidence enrich each other with unusually clear scope and limitations"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.4.4",
          "code": "S4",
          "title": "Candour, setbacks and limits",
          "principle": "Storytelling",
          "question": "S4 · Candour, setbacks and limits",
          "anchors": [
            "0 = Absent or seriously obstructive: A wholly promotional account obscures material setbacks",
            "1 = Weak: Setbacks are vague or detached from lessons",
            "2 = Adequate: Specific weaknesses or limitations are acknowledged",
            "3 = Strong: Candid setbacks, uncertainty and lessons inform the narrative",
            "4 = Exceptional: Unusually clear, balanced reflection explains difficult findings and how they changed decisions without performative negativity"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.4.5",
          "code": "S5",
          "title": "Narrative progression and next steps",
          "principle": "Storytelling",
          "question": "S5 · Narrative progression and next steps",
          "anchors": [
            "0 = Absent or seriously obstructive: The sequence has no understandable direction or ending",
            "1 = Weak: Disconnected sections and late stories make the reader assemble the arc",
            "2 = Adequate: A coherent progression reaches a useful conclusion",
            "3 = Strong: The narrative builds naturally from context to findings, limits and specific next steps",
            "4 = Exceptional: Exceptional narrative control sustains understanding and closes with memorable, proportionate next steps"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        }
      ]
    },
    {
      "name": "Data Presentation",
      "weight": 17.5,
      "criteria": [
        {
          "id": "report.5.1",
          "code": "D1",
          "title": "Choice of representation",
          "principle": "Data Presentation",
          "question": "D1 · Choice of representation",
          "anchors": [
            "0 = Absent or seriously obstructive: Evidence is represented in a materially confusing way",
            "1 = Weak: Inappropriate pies, 3D effects, tables or text make comparison difficult",
            "2 = Adequate: Representations are understandable with some friction",
            "3 = Strong: Appropriate charts, tables or well-edited prose make the evidence easy to compare",
            "4 = Exceptional: An exceptionally economical choice of form reveals the pattern without distortion; few or no charts can excel"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.5.2",
          "code": "D2",
          "title": "Labels and data legibility",
          "principle": "Data Presentation",
          "question": "D2 · Labels and data legibility",
          "anchors": [
            "0 = Absent or seriously obstructive: Important values or labels cannot be read or linked to the data",
            "1 = Weak: Small labels, clutter, awkward legends or tiny cells impede reading",
            "2 = Adequate: Values and labels are usable with some local effort",
            "3 = Strong: Direct labels, units and readable tables support effortless interpretation",
            "4 = Exceptional: Complex data remain exceptionally easy to decode, with excellent typographic and spatial handling; count data-label size here, not again under general typography"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.5.3",
          "code": "D3",
          "title": "Denominators, periods and scope",
          "principle": "Data Presentation",
          "question": "D3 · Denominators, periods and scope",
          "anchors": [
            "0 = Absent or seriously obstructive: Readers cannot tell what important figures refer to",
            "1 = Weak: Key numbers lack clear bases, periods or definitions",
            "2 = Adequate: Most important figures have understandable scope with gaps",
            "3 = Strong: Important figures consistently state their bases, periods and useful comparisons",
            "4 = Exceptional: Exceptionally concise framing makes scale, coverage and limits immediately clear without burdening the graphic"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.5.4",
          "code": "D4",
          "title": "Sources and uncertainty communication",
          "principle": "Data Presentation",
          "question": "D4 · Sources and uncertainty communication",
          "anchors": [
            "0 = Absent or seriously obstructive: Presentation materially obscures the provenance or limits of figures",
            "1 = Weak: Sources and caveats are hard to link to the numbers",
            "2 = Adequate: Sources and relevant caveats are generally findable",
            "3 = Strong: Sources, uncertainty and qualifications sit close to the evidence they explain",
            "4 = Exceptional: Exceptionally clear disclosure helps readers interpret uncertainty at the point of use; this does not independently verify the underlying evidence"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        },
        {
          "id": "report.5.5",
          "code": "D5",
          "title": "Takeaway and explanatory value",
          "principle": "Data Presentation",
          "question": "D5 · Takeaway and explanatory value",
          "anchors": [
            "0 = Absent or seriously obstructive: Data displays leave a misleading or unintelligible message",
            "1 = Weak: Figures are displayed without a clear takeaway",
            "2 = Adequate: Readers can infer the main message with some effort",
            "3 = Strong: Titles, annotations or nearby prose explain the useful finding",
            "4 = Exceptional: A precise, honest takeaway makes the pattern and its practical meaning immediately apparent"
          ],
          "evidence": "Inspect actual rendered typical and targeted pages and relevant source passages. Cite execution, consequence and physical page; presence earns no credit."
        }
      ]
    }
  ],
  "count": 25,
  "coverage": {
    "minimumPerPrinciple": 4,
    "minimumTotal": 22
  },
  "anchors": [
    "Seriously ineffective",
    "Weak",
    "Adequate or developing",
    "Genuinely good",
    "Excellent execution"
  ],
  "scoring": "Each applicable criterion scores 0–4 against execution anchors. Pillar points equal the pillar weight multiplied by the sum of its scores divided by four times the number of assessable criteria. Totals use unrounded contributions. At least four criteria in every pillar and 22 overall must be assessable. Unassessable and genuinely inapplicable criteria are disclosed and excluded from the denominator. A zero requires observed ineffective execution or demonstrated absence. Missing visual coverage or unresolved editorial inconsistency withholds the overall score. Indicative AI-assisted creative judgement.",
  "missing": "An established absence may score zero. Unassessable and genuinely inapplicable criteria carry a reason and are excluded from the denominator. Missing eligible evidence or coverage can withhold the total.",
  "instructions": "Use actual observed physical pages and criterion-specific execution anchors. Describe what typography, composition, sequence, storytelling or data displays accomplish for the reader. Preserve the distinction between absence of supporting evidence and genuinely ineffective execution. Do not infer technical accessibility, organisational impact or unseen material. Count each issue in its relevant category.",
  "limits": "An indicative creative assessment. Judgement depends on the publication, audience and material examined. The review does not establish technical PDF accessibility or verify the impact claimed in the report.",
  "record": {
    "previous": "2.1.0",
    "source": "Founder release brief, 19 December 2026.",
    "change": "Visual Design increases from 25% to 30%. Information Hierarchy drops from 30% to 17.5%, Readability & Copy from 25% to 17.5%, Storytelling rises from 10% to 17.5% and Data Presentation from 10% to 17.5%. The 25 criteria and anchors are retained.",
    "reason": "Give visual execution the largest weight while retaining four equally weighted editorial and communication dimensions."
  },
  "publication": "2026-12-19",
  "approval": "Founder approved in the release brief"
}'::jsonb)
ON CONFLICT (framework,version) DO NOTHING;
COMMIT;
