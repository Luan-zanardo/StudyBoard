import { NextRequest, NextResponse } from 'next/server'

export async function POST(req: NextRequest) {
  try {
    const { text } = await req.json()

    if (!text) {
      return NextResponse.json({ error: 'Nenhum texto fornecido' }, { status: 400 })
    }

    const apiKey = process.env.GEMINI_API_KEY
    if (!apiKey) {
      return NextResponse.json({ error: 'Chave API Gemini não configurada' }, { status: 500 })
    }

    const prompt = `
      Você é um assistente especializado em organizar planos de ensino acadêmicos.
      Sua tarefa é extrair todas as aulas e atividades de um plano de ensino fornecido.
      
      Retorne um JSON seguindo exatamente esta estrutura:
      {
        "lessons": [
          {
            "lesson_number": number,
            "date": "YYYY-MM-DD",
            "day": "string",
            "modality": "string",
            "description": "string",
            "is_exam": boolean,
            "is_presentation": boolean,
            "is_activity": boolean,
            "is_abp": boolean,
            "is_n1": boolean,
            "weight": number
          }
        ]
      }
      
      Regras:
      1. Se a data não tiver ano, use 2026.
      2. RESPONDA APENAS O JSON PURO.
      
      Texto:
      ${text}
    `

    // Lista de modelos e endpoints para tentar em sequência
    const attempts = [
      { model: "gemini-1.5-flash", version: "v1beta" },
      { model: "gemini-1.5-pro", version: "v1beta" },
      { model: "gemini-1.0-pro", version: "v1" }
    ]

    let responseData = null
    let lastError = ""

    for (const attempt of attempts) {
      try {
        const response = await fetch(
          `https://generativelanguage.googleapis.com/${attempt.version}/models/${attempt.model}:generateContent?key=${apiKey}`,
          {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              // Desativa filtros de segurança para evitar bloqueios indevidos
              safetySettings: [
                { category: "HARM_CATEGORY_HARASSMENT", threshold: "BLOCK_NONE" },
                { category: "HARM_CATEGORY_HATE_SPEECH", threshold: "BLOCK_NONE" },
                { category: "HARM_CATEGORY_SEXUALLY_EXPLICIT", threshold: "BLOCK_NONE" },
                { category: "HARM_CATEGORY_DANGEROUS_CONTENT", threshold: "BLOCK_NONE" }
              ]
            }),
          }
        )

        if (response.ok) {
          responseData = await response.json()
          break // Sucesso!
        } else {
          const err = await response.json()
          lastError = err.error?.message || "Erro desconhecido"
          console.warn(`Falha no modelo ${attempt.model}: ${lastError}`)
        }
      } catch (e: any) {
        lastError = e.message
      }
    }

    if (!responseData) {
      throw new Error(`Não foi possível conectar a nenhum modelo do Gemini. Último erro: ${lastError}`)
    }

    const responseText = responseData.candidates?.[0]?.content?.parts?.[0]?.text

    if (!responseText) {
      throw new Error('A IA não retornou conteúdo válido.')
    }

    // Limpeza robusta do JSON
    const jsonMatch = responseText.match(/\{[\s\S]*\}/)
    const cleanedJson = jsonMatch ? jsonMatch[0] : responseText

    return NextResponse.json(JSON.parse(cleanedJson))
  } catch (error: any) {
    console.error('Gemini Final Extraction Error:', error)
    return NextResponse.json({ error: `Erro na extração: ${error.message}` }, { status: 500 })
  }
}
