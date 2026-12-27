import { NextRequest, NextResponse } from 'next/server';
import { extractText } from 'unpdf';
import { verifySessionToken } from '@/lib/auth';
import { getGeminiClient } from '@/lib/gemini';
import { embedTexts, splitTextIntoChunks } from '@/lib/rag';
import { getWorkspaceStore } from '@/lib/store';

const MAX_PDF_BYTES = 10 * 1024 * 1024;

export async function POST(req: NextRequest) {
  const user = verifySessionToken(req.headers.get('authorization'));
  if (!user) {
    return NextResponse.json({ error: 'অননুমোদিত প্রবেশাধিকার।' }, { status: 401 });
  }

  try {
    const formData = await req.formData();
    const files = formData.getAll('files').filter((f): f is File => f instanceof File);

    if (files.length === 0) {
      return NextResponse.json(
        { error: 'কমপক্ষে একটি PDF ফাইল নির্বাচন করুন।' },
        { status: 400 }
      );
    }

    const store = getWorkspaceStore();
    const addedDocs = [];

    for (const file of files) {
      if (!file.name.toLowerCase().endsWith('.pdf')) {
        return NextResponse.json(
          { error: `${file.name} একটি বৈধ PDF ফাইল নয়।` },
          { status: 400 }
        );
      }
      if (file.size > MAX_PDF_BYTES) {
        return NextResponse.json(
          { error: `${file.name}-এর আকার ১০ MB-এর বেশি হতে পারবে না।` },
          { status: 400 }
        );
      }

      const arrayBuffer = await file.arrayBuffer();
      const buffer = Buffer.from(arrayBuffer);
      let extracted = '';

      try {
        const res = await extractText(new Uint8Array(arrayBuffer), {
          mergePages: true,
        });
        extracted = (res.text ?? '').trim();
      } catch {
        extracted = '';
      }

      // Fallback for scanned PDFs using Gemini multimodal document extraction
      if (!extracted) {
        try {
          const ai = getGeminiClient();
          const geminiRes = await ai.models.generateContent({
            model: 'gemini-4-hydrogen',
            contents: {
              parts: [
                {
                  inlineData: {
                    mimeType: 'application/pdf',
                    data: buffer.toString('base64'),
                  },
                },
                {
                  text: 'Extract all readable policy clauses, contract terms, pricing rules, SLA terms, and numerical limits verbatim from this PDF document. Return plain text only.',
                },
              ],
            },
          });
          extracted = (geminiRes.text ?? '').trim();
        } catch {
          extracted = '';
        }
      }

      if (!extracted) {
        return NextResponse.json(
          { error: `${file.name} থেকে পাঠযোগ্য টেক্সট পাওয়া যায়নি।` },
          { status: 400 }
        );
      }

      const textChunks = splitTextIntoChunks(extracted, 800, 150);
      const { embeddings, mode } = await embedTexts(textChunks);

      const docId = `doc-${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

      // Replace existing doc with same filename if re-uploaded
      const existingSameName = store.documents.find((d) => d.fileName === file.name);
      if (existingSameName) {
        store.documents = store.documents.filter((d) => d.id !== existingSameName.id);
        store.chunks = store.chunks.filter((c) => c.docId !== existingSameName.id);
      }

      const docSummary = {
        id: docId,
        fileName: file.name,
        chunkCount: textChunks.length,
        charCount: extracted.length,
        indexingMode: mode,
        uploadedAt: new Date().toISOString(),
      };

      store.documents.push(docSummary);
      textChunks.forEach((chunkText, idx) => {
        store.chunks.push({
          id: `${docId}-c${idx}`,
          docId,
          docName: file.name,
          text: chunkText,
          embedding: embeddings[idx],
        });
      });

      addedDocs.push(docSummary);
    }

    return NextResponse.json({
      added: addedDocs,
      documents: store.documents,
    });
  } catch {
    return NextResponse.json(
      { error: 'PDF প্রক্রিয়াকরণে সমস্যা হয়েছে।' },
      { status: 500 }
    );
  }
}

export async function DELETE(req: NextRequest) {
  const user = verifySessionToken(req.headers.get('authorization'));
  if (!user) {
    return NextResponse.json({ error: 'অননুমোদিত প্রবেশাধিকার।' }, { status: 401 });
  }

  const docId = req.nextUrl.searchParams.get('id');
  const store = getWorkspaceStore();

  if (docId) {
    store.documents = store.documents.filter((d) => d.id !== docId);
    store.chunks = store.chunks.filter((c) => c.docId !== docId);
  } else {
    store.documents = [];
    store.chunks = [];
  }

  return NextResponse.json({ documents: store.documents });
}
