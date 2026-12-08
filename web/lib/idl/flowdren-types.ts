/**
 * Program IDL in camelCase format in order to be used in JS/TS.
 *
 * Note that this is only a type helper and is not the actual IDL. The original
 * IDL can be found at `target/idl/flowdren.json`.
 */
export type Flowdren = {
  "address": "Ftx1BTP2NUhUUH3FseXxZiGgAFwg7DBkkgBKJL9oYoiJ",
  "metadata": {
    "name": "flowdren",
    "version": "0.2.0",
    "spec": "0.1.0",
    "description": "Flowdren: programmable treasury governance for PREDICT prediction markets"
  },
  "instructions": [
    {
      "name": "addApprover",
      "discriminator": [
        213,
        245,
        135,
        79,
        129,
        129,
        22,
        80
      ],
      "accounts": [
        {
          "name": "authority",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "authority"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "newApprover",
          "type": "pubkey"
        }
      ]
    },
    {
      "name": "approvePayout",
      "discriminator": [
        188,
        233,
        111,
        145,
        229,
        102,
        28,
        145
      ],
      "accounts": [
        {
          "name": "approver",
          "signer": true
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.authority",
                "account": "vault"
              }
            ]
          },
          "relations": [
            "pendingPayout"
          ]
        },
        {
          "name": "pendingPayout",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  101,
                  110,
                  100,
                  105,
                  110,
                  103,
                  45,
                  112,
                  97,
                  121,
                  111,
                  117,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "pending_payout.payout_id",
                "account": "pendingPayout"
              }
            ]
          }
        },
        {
          "name": "recipient",
          "relations": [
            "pendingPayout"
          ]
        },
        {
          "name": "recipientUsdcTokenAccount",
          "writable": true
        },
        {
          "name": "usdcTokenAccount",
          "writable": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": []
    },
    {
      "name": "approveTrade",
      "discriminator": [
        7,
        254,
        199,
        234,
        17,
        251,
        210,
        183
      ],
      "accounts": [
        {
          "name": "approver",
          "writable": true,
          "signer": true
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.authority",
                "account": "vault"
              }
            ]
          },
          "relations": [
            "proposal"
          ]
        },
        {
          "name": "proposal",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  97,
                  100,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "proposal.proposal_id",
                "account": "tradeProposal"
              }
            ]
          }
        },
        {
          "name": "vote",
          "docs": [
            "`init` fails if this approver already voted: no double votes."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  97,
                  100,
                  101,
                  45,
                  118,
                  111,
                  116,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "proposal"
              },
              {
                "kind": "account",
                "path": "approver"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "cancelPendingPayout",
      "discriminator": [
        139,
        85,
        200,
        209,
        4,
        182,
        17,
        164
      ],
      "accounts": [
        {
          "name": "authority",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "authority"
              }
            ]
          },
          "relations": [
            "pendingPayout"
          ]
        },
        {
          "name": "pendingPayout",
          "writable": true
        }
      ],
      "args": []
    },
    {
      "name": "cancelStream",
      "discriminator": [
        218,
        221,
        38,
        25,
        177,
        207,
        188,
        91
      ],
      "accounts": [
        {
          "name": "authority",
          "writable": true,
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "stream",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  116,
                  114,
                  101,
                  97,
                  109
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "recipient"
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "authority"
              }
            ]
          },
          "relations": [
            "stream"
          ]
        },
        {
          "name": "recipient",
          "relations": [
            "stream"
          ]
        },
        {
          "name": "recipientUsdcTokenAccount",
          "writable": true
        },
        {
          "name": "usdcTokenAccount",
          "writable": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": []
    },
    {
      "name": "cancelTrade",
      "discriminator": [
        124,
        66,
        91,
        59,
        175,
        107,
        208,
        120
      ],
      "accounts": [
        {
          "name": "caller",
          "signer": true
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.authority",
                "account": "vault"
              }
            ]
          },
          "relations": [
            "proposal"
          ]
        },
        {
          "name": "proposal",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  97,
                  100,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "proposal.proposal_id",
                "account": "tradeProposal"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "closeConfigProposal",
      "discriminator": [
        61,
        160,
        200,
        11,
        189,
        113,
        250,
        61
      ],
      "accounts": [
        {
          "name": "caller",
          "signer": true
        },
        {
          "name": "vault",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.authority",
                "account": "vault"
              }
            ]
          },
          "relations": [
            "proposal"
          ]
        },
        {
          "name": "proposal",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "proposal.proposal_id",
                "account": "configProposal"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "createConfigProposal",
      "discriminator": [
        203,
        82,
        247,
        8,
        199,
        55,
        210,
        176
      ],
      "accounts": [
        {
          "name": "proposer",
          "writable": true,
          "signer": true
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.authority",
                "account": "vault"
              }
            ]
          }
        },
        {
          "name": "proposal",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "vault.proposal_count",
                "account": "vault"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "change",
          "type": {
            "defined": {
              "name": "configChange"
            }
          }
        },
        {
          "name": "ttlSeconds",
          "type": "i64"
        }
      ]
    },
    {
      "name": "createOneTimePayout",
      "discriminator": [
        103,
        244,
        253,
        192,
        117,
        123,
        196,
        12
      ],
      "accounts": [
        {
          "name": "authority",
          "writable": true,
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "recipient"
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "authority"
              }
            ]
          }
        },
        {
          "name": "pendingPayout",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  101,
                  110,
                  100,
                  105,
                  110,
                  103,
                  45,
                  112,
                  97,
                  121,
                  111,
                  117,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "arg",
                "path": "payoutId"
              }
            ]
          }
        },
        {
          "name": "usdcTokenAccount",
          "writable": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "recipientUsdcTokenAccount",
          "writable": true
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "payoutId",
          "type": "u64"
        },
        {
          "name": "amount",
          "type": "u64"
        },
        {
          "name": "executeAfter",
          "type": "i64"
        }
      ]
    },
    {
      "name": "createStream",
      "discriminator": [
        71,
        188,
        111,
        127,
        108,
        40,
        229,
        158
      ],
      "accounts": [
        {
          "name": "authority",
          "writable": true,
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "recipient"
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "authority"
              }
            ]
          }
        },
        {
          "name": "stream",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  116,
                  114,
                  101,
                  97,
                  109
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "recipient"
              }
            ]
          }
        },
        {
          "name": "usdcTokenAccount",
          "relations": [
            "vault"
          ]
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "ratePerSecond",
          "type": "u64"
        },
        {
          "name": "startTimestamp",
          "type": "i64"
        },
        {
          "name": "endTimestamp",
          "type": "i64"
        }
      ]
    },
    {
      "name": "createTradeProposal",
      "discriminator": [
        111,
        192,
        207,
        203,
        23,
        33,
        211,
        210
      ],
      "accounts": [
        {
          "name": "proposer",
          "writable": true,
          "signer": true
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.authority",
                "account": "vault"
              }
            ]
          }
        },
        {
          "name": "usdcTokenAccount",
          "relations": [
            "vault"
          ]
        },
        {
          "name": "market"
        },
        {
          "name": "proposal",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  97,
                  100,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "vault.proposal_count",
                "account": "vault"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "args",
          "type": {
            "defined": {
              "name": "tradeProposalArgs"
            }
          }
        }
      ]
    },
    {
      "name": "deposit",
      "discriminator": [
        242,
        35,
        198,
        137,
        82,
        225,
        242,
        182
      ],
      "accounts": [
        {
          "name": "depositor",
          "signer": true
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.authority",
                "account": "vault"
              }
            ]
          }
        },
        {
          "name": "depositorUsdcTokenAccount",
          "writable": true
        },
        {
          "name": "usdcTokenAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116,
                  45,
                  117,
                  115,
                  100,
                  99
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              }
            ]
          },
          "relations": [
            "vault"
          ]
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": [
        {
          "name": "amount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "executeConfigProposal",
      "discriminator": [
        166,
        207,
        12,
        5,
        157,
        203,
        131,
        232
      ],
      "accounts": [
        {
          "name": "executor",
          "signer": true
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.authority",
                "account": "vault"
              }
            ]
          },
          "relations": [
            "proposal"
          ]
        },
        {
          "name": "proposal",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "proposal.proposal_id",
                "account": "configProposal"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "executePendingPayout",
      "discriminator": [
        229,
        164,
        220,
        16,
        228,
        69,
        201,
        137
      ],
      "accounts": [
        {
          "name": "approver",
          "signer": true
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.authority",
                "account": "vault"
              }
            ]
          },
          "relations": [
            "pendingPayout"
          ]
        },
        {
          "name": "pendingPayout",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  101,
                  110,
                  100,
                  105,
                  110,
                  103,
                  45,
                  112,
                  97,
                  121,
                  111,
                  117,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "pending_payout.payout_id",
                "account": "pendingPayout"
              }
            ]
          }
        },
        {
          "name": "recipient",
          "relations": [
            "pendingPayout"
          ]
        },
        {
          "name": "recipientUsdcTokenAccount",
          "writable": true
        },
        {
          "name": "usdcTokenAccount",
          "writable": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": []
    },
    {
      "name": "executeTrade",
      "discriminator": [
        77,
        16,
        192,
        135,
        13,
        0,
        106,
        97
      ],
      "accounts": [
        {
          "name": "executor",
          "writable": true,
          "signer": true
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.authority",
                "account": "vault"
              }
            ]
          },
          "relations": [
            "proposal"
          ]
        },
        {
          "name": "usdcTokenAccount",
          "writable": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "proposal",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  97,
                  100,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "proposal.proposal_id",
                "account": "tradeProposal"
              }
            ]
          }
        },
        {
          "name": "market",
          "writable": true,
          "relations": [
            "proposal"
          ]
        },
        {
          "name": "usdcMint",
          "relations": [
            "vault"
          ]
        },
        {
          "name": "yesMint",
          "writable": true
        },
        {
          "name": "noMint",
          "writable": true
        },
        {
          "name": "predictVault",
          "writable": true
        },
        {
          "name": "treasuryYes",
          "docs": [
            "Treasury-owned outcome token accounts (ATAs of the vault PDA)."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "const",
                "value": [
                  6,
                  221,
                  246,
                  225,
                  215,
                  101,
                  161,
                  147,
                  217,
                  203,
                  225,
                  70,
                  206,
                  235,
                  121,
                  172,
                  28,
                  180,
                  133,
                  237,
                  95,
                  91,
                  55,
                  145,
                  58,
                  140,
                  245,
                  133,
                  126,
                  255,
                  0,
                  169
                ]
              },
              {
                "kind": "account",
                "path": "yesMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "treasuryNo",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "const",
                "value": [
                  6,
                  221,
                  246,
                  225,
                  215,
                  101,
                  161,
                  147,
                  217,
                  203,
                  225,
                  70,
                  206,
                  235,
                  121,
                  172,
                  28,
                  180,
                  133,
                  237,
                  95,
                  91,
                  55,
                  145,
                  58,
                  140,
                  245,
                  133,
                  126,
                  255,
                  0,
                  169
                ]
              },
              {
                "kind": "account",
                "path": "noMint"
              }
            ],
            "program": {
              "kind": "const",
              "value": [
                140,
                151,
                37,
                143,
                78,
                36,
                137,
                241,
                187,
                61,
                16,
                41,
                20,
                142,
                13,
                131,
                11,
                90,
                19,
                153,
                218,
                255,
                16,
                132,
                4,
                142,
                123,
                216,
                219,
                233,
                248,
                89
              ]
            }
          }
        },
        {
          "name": "daoUsdc",
          "writable": true
        },
        {
          "name": "creatorUsdc",
          "writable": true
        },
        {
          "name": "position",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  111,
                  115,
                  105,
                  116,
                  105,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "market"
              }
            ]
          }
        },
        {
          "name": "predictProgram",
          "address": "GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y"
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "associatedTokenProgram",
          "address": "ATokenGPvbdGVxr1b2hvZbsiqW5xWH25efTNsLJA8knL"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "expireTrade",
      "discriminator": [
        239,
        159,
        231,
        250,
        222,
        50,
        57,
        202
      ],
      "accounts": [
        {
          "name": "caller",
          "signer": true
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.authority",
                "account": "vault"
              }
            ]
          },
          "relations": [
            "proposal"
          ]
        },
        {
          "name": "proposal",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  97,
                  100,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "proposal.proposal_id",
                "account": "tradeProposal"
              }
            ]
          }
        }
      ],
      "args": []
    },
    {
      "name": "initializeVault",
      "discriminator": [
        48,
        191,
        163,
        44,
        71,
        129,
        63,
        164
      ],
      "accounts": [
        {
          "name": "authority",
          "writable": true,
          "signer": true
        },
        {
          "name": "usdcMint"
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "authority"
              }
            ]
          }
        },
        {
          "name": "usdcTokenAccount",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116,
                  45,
                  117,
                  115,
                  100,
                  99
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              }
            ]
          }
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        },
        {
          "name": "rent",
          "address": "SysvarRent111111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "pauseStream",
      "discriminator": [
        245,
        31,
        118,
        229,
        0,
        108,
        166,
        82
      ],
      "accounts": [
        {
          "name": "authority",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "stream",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  116,
                  114,
                  101,
                  97,
                  109
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "recipient"
              }
            ]
          }
        },
        {
          "name": "vault",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "authority"
              }
            ]
          },
          "relations": [
            "stream"
          ]
        },
        {
          "name": "recipient",
          "relations": [
            "stream"
          ]
        }
      ],
      "args": [
        {
          "name": "paused",
          "type": "bool"
        }
      ]
    },
    {
      "name": "rejectTrade",
      "discriminator": [
        147,
        133,
        74,
        223,
        57,
        232,
        76,
        80
      ],
      "accounts": [
        {
          "name": "approver",
          "writable": true,
          "signer": true
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.authority",
                "account": "vault"
              }
            ]
          },
          "relations": [
            "proposal"
          ]
        },
        {
          "name": "proposal",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  97,
                  100,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "proposal.proposal_id",
                "account": "tradeProposal"
              }
            ]
          }
        },
        {
          "name": "vote",
          "docs": [
            "`init` fails if this approver already voted: no double votes."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  97,
                  100,
                  101,
                  45,
                  118,
                  111,
                  116,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "proposal"
              },
              {
                "kind": "account",
                "path": "approver"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": []
    },
    {
      "name": "removeApprover",
      "discriminator": [
        214,
        72,
        133,
        48,
        50,
        58,
        227,
        224
      ],
      "accounts": [
        {
          "name": "authority",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "authority"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "approver",
          "type": "pubkey"
        }
      ]
    },
    {
      "name": "reportAccounting",
      "discriminator": [
        249,
        101,
        41,
        235,
        153,
        142,
        215,
        207
      ],
      "accounts": [
        {
          "name": "vault",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.authority",
                "account": "vault"
              }
            ]
          }
        },
        {
          "name": "usdcTokenAccount",
          "relations": [
            "vault"
          ]
        }
      ],
      "args": []
    },
    {
      "name": "setApprovalThreshold",
      "discriminator": [
        136,
        178,
        240,
        249,
        212,
        42,
        150,
        63
      ],
      "accounts": [
        {
          "name": "authority",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "authority"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "threshold",
          "type": "u8"
        }
      ]
    },
    {
      "name": "setMaxTradeAmount",
      "discriminator": [
        202,
        215,
        156,
        117,
        96,
        123,
        243,
        144
      ],
      "accounts": [
        {
          "name": "authority",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "authority"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "maxTradeAmount",
          "type": "u64"
        }
      ]
    },
    {
      "name": "setPayoutThreshold",
      "discriminator": [
        233,
        213,
        158,
        192,
        59,
        25,
        209,
        196
      ],
      "accounts": [
        {
          "name": "authority",
          "signer": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "authority"
              }
            ]
          }
        }
      ],
      "args": [
        {
          "name": "threshold",
          "type": "u64"
        }
      ]
    },
    {
      "name": "settlePosition",
      "discriminator": [
        33,
        156,
        74,
        218,
        215,
        42,
        112,
        175
      ],
      "accounts": [
        {
          "name": "caller",
          "docs": [
            "Anyone may settle: proceeds can only flow into the treasury."
          ],
          "signer": true
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.authority",
                "account": "vault"
              }
            ]
          },
          "relations": [
            "position"
          ]
        },
        {
          "name": "usdcTokenAccount",
          "writable": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "position",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  112,
                  111,
                  115,
                  105,
                  116,
                  105,
                  111,
                  110
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "market"
              }
            ]
          }
        },
        {
          "name": "market",
          "relations": [
            "position"
          ]
        },
        {
          "name": "usdcMint",
          "relations": [
            "vault"
          ]
        },
        {
          "name": "yesMint",
          "writable": true,
          "relations": [
            "position"
          ]
        },
        {
          "name": "noMint",
          "writable": true,
          "relations": [
            "position"
          ]
        },
        {
          "name": "predictVault",
          "writable": true
        },
        {
          "name": "treasuryYes",
          "writable": true,
          "relations": [
            "position"
          ]
        },
        {
          "name": "treasuryNo",
          "writable": true,
          "relations": [
            "position"
          ]
        },
        {
          "name": "predictProgram",
          "address": "GV1FMGHRYBjQLaghE5fnGuYCuCcpdt3GD5xEX3TwN16y"
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": []
    },
    {
      "name": "voteConfigProposal",
      "discriminator": [
        185,
        145,
        236,
        127,
        45,
        236,
        68,
        118
      ],
      "accounts": [
        {
          "name": "approver",
          "writable": true,
          "signer": true
        },
        {
          "name": "vault",
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.authority",
                "account": "vault"
              }
            ]
          },
          "relations": [
            "proposal"
          ]
        },
        {
          "name": "proposal",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  99,
                  111,
                  110,
                  102,
                  105,
                  103
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "proposal.proposal_id",
                "account": "configProposal"
              }
            ]
          }
        },
        {
          "name": "vote",
          "docs": [
            "`init` fails if this approver already voted: no double votes."
          ],
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  116,
                  114,
                  97,
                  100,
                  101,
                  45,
                  118,
                  111,
                  116,
                  101
                ]
              },
              {
                "kind": "account",
                "path": "proposal"
              },
              {
                "kind": "account",
                "path": "approver"
              }
            ]
          }
        },
        {
          "name": "systemProgram",
          "address": "11111111111111111111111111111111"
        }
      ],
      "args": [
        {
          "name": "approve",
          "type": "bool"
        }
      ]
    },
    {
      "name": "withdrawFromStream",
      "discriminator": [
        212,
        121,
        131,
        162,
        71,
        89,
        64,
        177
      ],
      "accounts": [
        {
          "name": "recipient",
          "signer": true,
          "relations": [
            "stream"
          ]
        },
        {
          "name": "stream",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  115,
                  116,
                  114,
                  101,
                  97,
                  109
                ]
              },
              {
                "kind": "account",
                "path": "vault"
              },
              {
                "kind": "account",
                "path": "recipient"
              }
            ]
          }
        },
        {
          "name": "vault",
          "writable": true,
          "pda": {
            "seeds": [
              {
                "kind": "const",
                "value": [
                  118,
                  97,
                  117,
                  108,
                  116
                ]
              },
              {
                "kind": "account",
                "path": "vault.authority",
                "account": "vault"
              }
            ]
          },
          "relations": [
            "stream"
          ]
        },
        {
          "name": "recipientUsdcTokenAccount",
          "writable": true
        },
        {
          "name": "usdcTokenAccount",
          "writable": true,
          "relations": [
            "vault"
          ]
        },
        {
          "name": "tokenProgram",
          "address": "TokenkegQfeZyiNwAJbNbGKPFXCWuBvf9Ss623VQ5DA"
        }
      ],
      "args": []
    }
  ],
  "accounts": [
    {
      "name": "configProposal",
      "discriminator": [
        159,
        239,
        163,
        63,
        154,
        191,
        78,
        98
      ]
    },
    {
      "name": "marketPosition",
      "discriminator": [
        136,
        12,
        225,
        19,
        231,
        148,
        194,
        134
      ]
    },
    {
      "name": "pendingPayout",
      "discriminator": [
        239,
        77,
        254,
        154,
        7,
        99,
        62,
        144
      ]
    },
    {
      "name": "stream",
      "discriminator": [
        166,
        224,
        59,
        4,
        202,
        10,
        186,
        83
      ]
    },
    {
      "name": "tradeApproval",
      "discriminator": [
        93,
        159,
        13,
        149,
        6,
        68,
        144,
        165
      ]
    },
    {
      "name": "tradeProposal",
      "discriminator": [
        89,
        131,
        99,
        60,
        98,
        34,
        235,
        216
      ]
    },
    {
      "name": "vault",
      "discriminator": [
        211,
        8,
        232,
        43,
        2,
        152,
        117,
        119
      ]
    }
  ],
  "events": [
    {
      "name": "accountingReport",
      "discriminator": [
        146,
        198,
        7,
        23,
        11,
        111,
        124,
        67
      ]
    },
    {
      "name": "configProposalUpdated",
      "discriminator": [
        96,
        114,
        91,
        121,
        30,
        109,
        118,
        10
      ]
    },
    {
      "name": "deposited",
      "discriminator": [
        111,
        141,
        26,
        45,
        161,
        35,
        100,
        57
      ]
    },
    {
      "name": "fundsPaidOut",
      "discriminator": [
        208,
        185,
        253,
        171,
        129,
        38,
        189,
        186
      ]
    },
    {
      "name": "governanceConfigChanged",
      "discriminator": [
        182,
        184,
        83,
        151,
        228,
        73,
        131,
        56
      ]
    },
    {
      "name": "limitsChanged",
      "discriminator": [
        124,
        11,
        98,
        161,
        150,
        103,
        33,
        110
      ]
    },
    {
      "name": "positionSettledEvent",
      "discriminator": [
        52,
        75,
        85,
        82,
        141,
        29,
        2,
        150
      ]
    },
    {
      "name": "tradeClosed",
      "discriminator": [
        65,
        245,
        176,
        171,
        79,
        161,
        47,
        121
      ]
    },
    {
      "name": "tradeExecuted",
      "discriminator": [
        41,
        110,
        64,
        129,
        60,
        79,
        179,
        80
      ]
    },
    {
      "name": "tradeProposed",
      "discriminator": [
        119,
        113,
        214,
        38,
        23,
        142,
        28,
        147
      ]
    },
    {
      "name": "tradeVoted",
      "discriminator": [
        94,
        117,
        57,
        236,
        25,
        100,
        242,
        56
      ]
    },
    {
      "name": "vaultInitialized",
      "discriminator": [
        180,
        43,
        207,
        2,
        18,
        71,
        3,
        75
      ]
    }
  ],
  "errors": [
    {
      "code": 6000,
      "name": "invalidAmount",
      "msg": "Amount must be greater than zero"
    },
    {
      "code": 6001,
      "name": "mathOverflow",
      "msg": "Math overflow"
    },
    {
      "code": 6002,
      "name": "invalidTokenOwner",
      "msg": "Token account owner is invalid"
    },
    {
      "code": 6003,
      "name": "invalidMint",
      "msg": "Token mint is invalid"
    },
    {
      "code": 6004,
      "name": "invalidTimestamp",
      "msg": "Invalid timestamp"
    },
    {
      "code": 6005,
      "name": "insufficientBalance",
      "msg": "Insufficient available (unreserved) treasury balance"
    },
    {
      "code": 6006,
      "name": "streamPaused",
      "msg": "Stream is paused"
    },
    {
      "code": 6007,
      "name": "streamNotStarted",
      "msg": "Stream has not started"
    },
    {
      "code": 6008,
      "name": "nothingToWithdraw",
      "msg": "Nothing to withdraw"
    },
    {
      "code": 6009,
      "name": "payoutAlreadyExecuted",
      "msg": "This payout has already been executed"
    },
    {
      "code": 6010,
      "name": "insufficientApprovals",
      "msg": "Insufficient approvals"
    },
    {
      "code": 6011,
      "name": "notAnApprover",
      "msg": "Signer is not a registered approver for this vault"
    },
    {
      "code": 6012,
      "name": "alreadyApproved",
      "msg": "Approver has already approved this payout"
    },
    {
      "code": 6013,
      "name": "payoutNotReady",
      "msg": "Payout execute_after time has not been reached"
    },
    {
      "code": 6014,
      "name": "maxApproversReached",
      "msg": "Vault already has the maximum number of approvers"
    },
    {
      "code": 6015,
      "name": "thresholdTooHigh",
      "msg": "Approval threshold cannot exceed the number of approvers"
    },
    {
      "code": 6016,
      "name": "alreadyAnApprover",
      "msg": "Pubkey is already registered as an approver"
    },
    {
      "code": 6017,
      "name": "exceedsUnilateralLimit",
      "msg": "Amount exceeds the authority's unilateral spending limit; use an approval-gated payout"
    },
    {
      "code": 6018,
      "name": "staleConfiguration",
      "msg": "Approver/threshold configuration changed since this item was created"
    },
    {
      "code": 6019,
      "name": "notAMember",
      "msg": "Signer is not a treasury member (authority or approver)"
    },
    {
      "code": 6020,
      "name": "thresholdNotConfigured",
      "msg": "Trading requires an approval threshold of at least 1"
    },
    {
      "code": 6021,
      "name": "exceedsTradeLimit",
      "msg": "Trade amount exceeds the vault's per-trade limit"
    },
    {
      "code": 6022,
      "name": "invalidProposalState",
      "msg": "Proposal is not in a state that allows this action"
    },
    {
      "code": 6023,
      "name": "proposalExpired",
      "msg": "Proposal has expired"
    },
    {
      "code": 6024,
      "name": "proposalNotExpired",
      "msg": "Proposal has not expired yet"
    },
    {
      "code": 6025,
      "name": "invalidTtl",
      "msg": "Proposal time-to-live is out of bounds"
    },
    {
      "code": 6026,
      "name": "rationaleTooLong",
      "msg": "Rationale is too long"
    },
    {
      "code": 6027,
      "name": "invalidMarket",
      "msg": "Account is not a PREDICT market"
    },
    {
      "code": 6028,
      "name": "marketCollateralMismatch",
      "msg": "Market collateral does not match the treasury mint"
    },
    {
      "code": 6029,
      "name": "marketResolved",
      "msg": "Market is resolved"
    },
    {
      "code": 6030,
      "name": "marketNotResolved",
      "msg": "Market is not resolved"
    },
    {
      "code": 6031,
      "name": "marketExpired",
      "msg": "Market has expired"
    },
    {
      "code": 6032,
      "name": "marketAccountMismatch",
      "msg": "Account does not match the market"
    },
    {
      "code": 6033,
      "name": "slippageExceeded",
      "msg": "Received less than the minimum output"
    },
    {
      "code": 6034,
      "name": "unexpectedSpend",
      "msg": "Treasury spent an unexpected USDC amount during the trade"
    },
    {
      "code": 6035,
      "name": "positionSettled",
      "msg": "Position is already settled"
    },
    {
      "code": 6036,
      "name": "unauthorized",
      "msg": "Only the proposer or the vault authority may do this"
    },
    {
      "code": 6037,
      "name": "streamMustBeBounded",
      "msg": "Streams must have an end timestamp"
    },
    {
      "code": 6038,
      "name": "governanceRequired",
      "msg": "Governance is active: this change loosens it and needs an approved config proposal"
    },
    {
      "code": 6039,
      "name": "invalidConfigChange",
      "msg": "Config change is invalid for the current configuration"
    }
  ],
  "types": [
    {
      "name": "accountingReport",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "tokenBalance",
            "type": "u64"
          },
          {
            "name": "ledgerBalance",
            "type": "u64"
          },
          {
            "name": "reserved",
            "type": "u64"
          },
          {
            "name": "available",
            "type": "u64"
          },
          {
            "name": "reconciled",
            "type": "bool"
          }
        ]
      }
    },
    {
      "name": "configChange",
      "docs": [
        "A change to the vault's governance configuration."
      ],
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "addApprover",
            "fields": [
              "pubkey"
            ]
          },
          {
            "name": "removeApprover",
            "fields": [
              "pubkey"
            ]
          },
          {
            "name": "setApprovalThreshold",
            "fields": [
              "u8"
            ]
          },
          {
            "name": "setPayoutThreshold",
            "fields": [
              "u64"
            ]
          },
          {
            "name": "setMaxTradeAmount",
            "fields": [
              "u64"
            ]
          }
        ]
      }
    },
    {
      "name": "configProposal",
      "docs": [
        "Governed configuration change. PDA seeds: [\"config\", vault, proposal_id].",
        "",
        "Once governance is active (`approval_threshold >= 1`) the authority alone",
        "may only tighten the configuration. Anything that loosens it (adding or",
        "removing approvers, lowering the threshold, raising a limit) must pass",
        "through one of these, approved by the current threshold. `proposal_id`",
        "shares `vault.proposal_count` with trade proposals."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "proposalId",
            "type": "u64"
          },
          {
            "name": "proposer",
            "type": "pubkey"
          },
          {
            "name": "change",
            "type": {
              "defined": {
                "name": "configChange"
              }
            }
          },
          {
            "name": "approvals",
            "type": "u8"
          },
          {
            "name": "rejections",
            "type": "u8"
          },
          {
            "name": "requiredApprovals",
            "docs": [
              "Threshold snapshot at creation."
            ],
            "type": "u8"
          },
          {
            "name": "configVersion",
            "type": "u32"
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "proposalStatus"
              }
            }
          },
          {
            "name": "createdAt",
            "type": "i64"
          },
          {
            "name": "expiresAt",
            "type": "i64"
          },
          {
            "name": "executedAt",
            "type": "i64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "configProposalUpdated",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "proposal",
            "type": "pubkey"
          },
          {
            "name": "proposalId",
            "type": "u64"
          },
          {
            "name": "change",
            "type": {
              "defined": {
                "name": "configChange"
              }
            }
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "proposalStatus"
              }
            }
          },
          {
            "name": "approvals",
            "type": "u8"
          },
          {
            "name": "rejections",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "deposited",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "depositor",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "vaultBalance",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "fundsPaidOut",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "recipient",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "kind",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "governanceConfigChanged",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "approverCount",
            "type": "u8"
          },
          {
            "name": "approvalThreshold",
            "type": "u8"
          },
          {
            "name": "configVersion",
            "type": "u32"
          }
        ]
      }
    },
    {
      "name": "limitsChanged",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "payoutThreshold",
            "type": "u64"
          },
          {
            "name": "maxTradeAmount",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "marketPosition",
      "docs": [
        "The treasury's exposure to one PREDICT market. PDA seeds: [\"position\", vault, market].",
        "",
        "Outcome tokens themselves sit in associated token accounts owned by the",
        "vault PDA; those balances are the source of truth for holdings. The",
        "counters here are cumulative flows measured from balance deltas."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "market",
            "type": "pubkey"
          },
          {
            "name": "yesMint",
            "type": "pubkey"
          },
          {
            "name": "noMint",
            "type": "pubkey"
          },
          {
            "name": "treasuryYes",
            "type": "pubkey"
          },
          {
            "name": "treasuryNo",
            "type": "pubkey"
          },
          {
            "name": "usdcInvested",
            "type": "u64"
          },
          {
            "name": "usdcReturned",
            "type": "u64"
          },
          {
            "name": "yesBought",
            "type": "u64"
          },
          {
            "name": "noBought",
            "type": "u64"
          },
          {
            "name": "yesSold",
            "type": "u64"
          },
          {
            "name": "noSold",
            "type": "u64"
          },
          {
            "name": "tradeCount",
            "type": "u32"
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "positionStatus"
              }
            }
          },
          {
            "name": "realizedPnl",
            "docs": [
              "usdc_returned - usdc_invested; only set once settled."
            ],
            "type": "i64"
          },
          {
            "name": "openedAt",
            "type": "i64"
          },
          {
            "name": "settledAt",
            "type": "i64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "outcomeSide",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "yes"
          },
          {
            "name": "no"
          }
        ]
      }
    },
    {
      "name": "pendingPayout",
      "docs": [
        "One-time payout. PDA seeds: [\"pending-payout\", vault, payout_id].",
        "While unexecuted, `amount` is held in `vault.reserved`."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "recipient",
            "type": "pubkey"
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "payoutId",
            "type": "u64"
          },
          {
            "name": "executeAfter",
            "type": "i64"
          },
          {
            "name": "approvedMask",
            "type": "u8"
          },
          {
            "name": "requiredApprovals",
            "docs": [
              "Approvals needed (snapshot at creation; 0 = time-locked only)."
            ],
            "type": "u8"
          },
          {
            "name": "configVersion",
            "type": "u32"
          },
          {
            "name": "executed",
            "type": "bool"
          },
          {
            "name": "cancelled",
            "type": "bool"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "positionSettledEvent",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "market",
            "type": "pubkey"
          },
          {
            "name": "usdcReceived",
            "type": "u64"
          },
          {
            "name": "usdcInvested",
            "type": "u64"
          },
          {
            "name": "usdcReturned",
            "type": "u64"
          },
          {
            "name": "realizedPnl",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "positionStatus",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "open"
          },
          {
            "name": "settled"
          }
        ]
      }
    },
    {
      "name": "proposalStatus",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "pending"
          },
          {
            "name": "approved"
          },
          {
            "name": "rejected"
          },
          {
            "name": "executed"
          },
          {
            "name": "cancelled"
          },
          {
            "name": "expired"
          }
        ]
      }
    },
    {
      "name": "stream",
      "docs": [
        "Bounded payment stream. PDA seeds: [\"stream\", vault, recipient].",
        "",
        "`total_amount - total_withdrawn` is held in `vault.reserved` for the",
        "stream's whole life. Pausing freezes *withdrawals* only; accrual continues",
        "(documented withdrawal-freeze semantics)."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "recipient",
            "type": "pubkey"
          },
          {
            "name": "ratePerSecond",
            "type": "u64"
          },
          {
            "name": "startTimestamp",
            "type": "i64"
          },
          {
            "name": "endTimestamp",
            "type": "i64"
          },
          {
            "name": "totalAmount",
            "type": "u64"
          },
          {
            "name": "totalWithdrawn",
            "type": "u64"
          },
          {
            "name": "paused",
            "type": "bool"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "tradeAction",
      "type": {
        "kind": "enum",
        "variants": [
          {
            "name": "buy"
          },
          {
            "name": "sell"
          }
        ]
      }
    },
    {
      "name": "tradeApproval",
      "docs": [
        "One approver's vote on one proposal. PDA seeds: [\"trade-vote\", proposal, approver].",
        "The PDA's existence is what prevents double voting."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "proposal",
            "type": "pubkey"
          },
          {
            "name": "approver",
            "type": "pubkey"
          },
          {
            "name": "approve",
            "type": "bool"
          },
          {
            "name": "votedAt",
            "type": "i64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "tradeClosed",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "proposal",
            "type": "pubkey"
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "proposalStatus"
              }
            }
          },
          {
            "name": "released",
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "tradeExecuted",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "proposal",
            "type": "pubkey"
          },
          {
            "name": "market",
            "type": "pubkey"
          },
          {
            "name": "action",
            "type": {
              "defined": {
                "name": "tradeAction"
              }
            }
          },
          {
            "name": "side",
            "type": {
              "defined": {
                "name": "outcomeSide"
              }
            }
          },
          {
            "name": "inputSpent",
            "type": "u64"
          },
          {
            "name": "outputReceived",
            "type": "u64"
          },
          {
            "name": "executor",
            "type": "pubkey"
          }
        ]
      }
    },
    {
      "name": "tradeProposal",
      "docs": [
        "Governed trade on a PREDICT market. PDA seeds: [\"trade\", vault, proposal_id]."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "proposalId",
            "type": "u64"
          },
          {
            "name": "proposer",
            "type": "pubkey"
          },
          {
            "name": "market",
            "type": "pubkey"
          },
          {
            "name": "action",
            "type": {
              "defined": {
                "name": "tradeAction"
              }
            }
          },
          {
            "name": "side",
            "type": {
              "defined": {
                "name": "outcomeSide"
              }
            }
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "minOutput",
            "type": "u64"
          },
          {
            "name": "rationale",
            "type": "string"
          },
          {
            "name": "approvals",
            "type": "u8"
          },
          {
            "name": "rejections",
            "type": "u8"
          },
          {
            "name": "requiredApprovals",
            "docs": [
              "Threshold snapshot at creation."
            ],
            "type": "u8"
          },
          {
            "name": "configVersion",
            "type": "u32"
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "proposalStatus"
              }
            }
          },
          {
            "name": "createdAt",
            "type": "i64"
          },
          {
            "name": "expiresAt",
            "type": "i64"
          },
          {
            "name": "executedAt",
            "type": "i64"
          },
          {
            "name": "inputSpent",
            "docs": [
              "Actual amounts measured from token-balance deltas at execution."
            ],
            "type": "u64"
          },
          {
            "name": "outputReceived",
            "type": "u64"
          },
          {
            "name": "bump",
            "type": "u8"
          }
        ]
      }
    },
    {
      "name": "tradeProposalArgs",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "action",
            "type": {
              "defined": {
                "name": "tradeAction"
              }
            }
          },
          {
            "name": "side",
            "type": {
              "defined": {
                "name": "outcomeSide"
              }
            }
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "minOutput",
            "type": "u64"
          },
          {
            "name": "ttlSeconds",
            "type": "i64"
          },
          {
            "name": "rationale",
            "type": "string"
          }
        ]
      }
    },
    {
      "name": "tradeProposed",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "proposal",
            "type": "pubkey"
          },
          {
            "name": "proposalId",
            "type": "u64"
          },
          {
            "name": "proposer",
            "type": "pubkey"
          },
          {
            "name": "market",
            "type": "pubkey"
          },
          {
            "name": "action",
            "type": {
              "defined": {
                "name": "tradeAction"
              }
            }
          },
          {
            "name": "side",
            "type": {
              "defined": {
                "name": "outcomeSide"
              }
            }
          },
          {
            "name": "amount",
            "type": "u64"
          },
          {
            "name": "minOutput",
            "type": "u64"
          },
          {
            "name": "expiresAt",
            "type": "i64"
          }
        ]
      }
    },
    {
      "name": "tradeVoted",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "proposal",
            "type": "pubkey"
          },
          {
            "name": "approver",
            "type": "pubkey"
          },
          {
            "name": "approve",
            "type": "bool"
          },
          {
            "name": "approvals",
            "type": "u8"
          },
          {
            "name": "rejections",
            "type": "u8"
          },
          {
            "name": "status",
            "type": {
              "defined": {
                "name": "proposalStatus"
              }
            }
          }
        ]
      }
    },
    {
      "name": "vault",
      "docs": [
        "Treasury vault. PDA seeds: [\"vault\", authority].",
        "",
        "Accounting model (all amounts in USDC base units):",
        "",
        "ledger_balance = total_deposited + total_divested + total_redeemed",
        "- total_withdrawn - total_invested",
        "",
        "Every USDC movement in or out of `usdc_token_account` goes through this",
        "program and updates exactly one of those counters, so",
        "`ledger_balance == usdc_token_account.amount` unless someone transfers",
        "USDC in directly (then `amount > ledger_balance`).",
        "",
        "`reserved` is capital committed but not yet spent (pending payouts,",
        "remaining stream budgets, open buy proposals). Availability is always",
        "computed from the *actual* token balance:",
        "",
        "available = usdc_token_account.amount - reserved",
        "",
        "and every reservation requires `available >= amount`, so two commitments",
        "can never claim the same USDC."
      ],
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "authority",
            "type": "pubkey"
          },
          {
            "name": "usdcMint",
            "type": "pubkey"
          },
          {
            "name": "usdcTokenAccount",
            "type": "pubkey"
          },
          {
            "name": "totalDeposited",
            "type": "u64"
          },
          {
            "name": "totalWithdrawn",
            "docs": [
              "Paid out to recipients (streams + payouts)."
            ],
            "type": "u64"
          },
          {
            "name": "totalInvested",
            "docs": [
              "USDC spent buying outcome tokens."
            ],
            "type": "u64"
          },
          {
            "name": "totalDivested",
            "docs": [
              "USDC received from selling outcome tokens before resolution."
            ],
            "type": "u64"
          },
          {
            "name": "totalRedeemed",
            "docs": [
              "USDC received from settling resolved positions."
            ],
            "type": "u64"
          },
          {
            "name": "reserved",
            "docs": [
              "Committed-but-unspent capital."
            ],
            "type": "u64"
          },
          {
            "name": "bump",
            "type": "u8"
          },
          {
            "name": "tokenAccountBump",
            "type": "u8"
          },
          {
            "name": "approvers",
            "type": {
              "array": [
                "pubkey",
                5
              ]
            }
          },
          {
            "name": "approverCount",
            "type": "u8"
          },
          {
            "name": "approvalThreshold",
            "type": "u8"
          },
          {
            "name": "payoutThreshold",
            "docs": [
              "The authority's remaining unilateral budget: USDC it may still move",
              "without approvals (payouts and stream budgets), consumed as it is",
              "used. Only meaningful when `approval_threshold > 0`; raising it then",
              "requires an approved config proposal."
            ],
            "type": "u64"
          },
          {
            "name": "maxTradeAmount",
            "docs": [
              "Per-trade USDC cap for buy proposals."
            ],
            "type": "u64"
          },
          {
            "name": "configVersion",
            "docs": [
              "Incremented whenever approvers or the threshold change. Votes cast",
              "under an older configuration are not counted."
            ],
            "type": "u32"
          },
          {
            "name": "proposalCount",
            "docs": [
              "Next trade proposal id."
            ],
            "type": "u64"
          }
        ]
      }
    },
    {
      "name": "vaultInitialized",
      "type": {
        "kind": "struct",
        "fields": [
          {
            "name": "vault",
            "type": "pubkey"
          },
          {
            "name": "authority",
            "type": "pubkey"
          },
          {
            "name": "usdcMint",
            "type": "pubkey"
          }
        ]
      }
    }
  ]
};
