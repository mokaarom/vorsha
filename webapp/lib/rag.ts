import { supabase } from './supabase';

const KNOWLEDGE_BASE_TITLES = [
  '১_নতুন_জাতীয়_পরিচয়পত্র_NID_আবেদন_গাইড',
  '২_ই_পাসপোর্ট_e_Passport_আবেদন_ও_প্রাপ্তি_গাইড',
  '৩_ডিজিটাল_জন্ম_নিবন্ধন_সনদ_আবেদন_গাইড',
  '৪_বিআরটিএ_BRTA_স্মার্ট_কার্ড_ড্রাইভিং_লাইসেন্স_গাইড',
  '৫_পুলিশ_ক্লিয়ারেন্স_সার্টিফিকেট_আবেদন_গাইড',
  '৬_ই_টিআইএন_e_TIN_সার্টিফিকেট_আবেদন_গাইড',
  '৭_জমির_ই_নামজারি_e_Mutation_আবেদন_গাইড',
  '৮_ট্রেড_লাইসেন্স_Trade_License_আবেদন_গাইড',
  '৯_জমির_খতিয়ান_বা_পর্চা_ও_মৌজা_ম্যাপ_সংগ্রহ_গাইড',
  '১০_অনলাইন_বিবাহ_ও_তালাক_নিবন্ধন_ও_সনদ_প্রাপ্তি_গাইড',
  '১১_অনলাইন_আয়কর_রিটার্ন_e_Return_দাখিল_ও_প্রাপ্তিস্বীকার_গাইড',
  '১২_জমির_অনলাইন_ভূমি_উন্নয়ন_কর_খাজনা_পরিশোধ_গাইড',
  '১৩_অনলাইন_জেনারেল_ডায়েরি_GD_ও_অভিযোগ_দায়ের_গাইড',
  '১৪_বাংলাদেশ_সঞ্চয়পত্র_ক্রয়_ও_নগদায়ন_আবেদন_গাইড',
  '১৫_জাতীয়_পরিচয়পত্র_NID_তথ্য_সংশোধন_ও_রি_ইস্যু_গাইড',
  '১৬_ওয়ারিশ_সনদপত্র_Succession_Certificate_আবেদন_গাইড',
  '১৭_ডিজিটাল_মৃত্যু_নিবন্ধন_সনদ_আবেদন_গাইড',
  '১৮_আরজেএসসি_RJSC_কোম্পানি_নিবন্ধন_ও_নাম_ছাড়পত্র_গাইড',
  '১৯_ভ্যাট_VAT_BIN_নিবন্ধন_ও_সার্টিফিকেট_আবেদন_গাইড',
  '২০_নতুন_বিদ্যুৎ_সংযোগ_DPDC_DESCO_পল্লী_বিদ্যুৎ_গাইড',
  'Bangladesh Constitution',
];

export async function askVorshaRag(query: string): Promise<string> {
  let contextText = '';

  try {
    const { data } = await supabase
      .from('documents')
      .select('title, content')
      .textSearch('content', query.split(' ').slice(0, 3).join(' | '), { type: 'plain' })
      .limit(3);

    if (data && data.length > 0) {
      contextText = data.map((d) => `[${d.title}]\n${d.content}`).join('\n\n');
    }
  } catch {
    // Fallback to built-in guide index
  }

  const apiKey = process.env.NEXT_PUBLIC_GEMINI_API_KEY;
  if (!apiKey) {
    return `আপনার প্রশ্ন ("${query}") গ্রহণ করা হয়েছে।`;
  }

  const prompt = contextText
    ? `You are Vorsha, a helpful Bangladesh government citizen services assistant. Answer in the same language as the user (Bangla or English) using the official guide context below.\n\nContext:\n${contextText}\n\nUser Question: ${query}`
    : `You are Vorsha, a helpful Bangladesh government citizen services assistant with knowledge of these official guides: ${KNOWLEDGE_BASE_TITLES.join(', ')}. Answer clearly and concisely in the same language as the user (Bangla or English).\n\nUser Question: ${query}`;

  try {
    const res = await fetch('https://generativelanguage.googleapis.com/v1beta/interactions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'x-goog-api-key': apiKey,
      },
      body: JSON.stringify({
        model: 'gemini-4-hydrogen',
        input: prompt,
      }),
    });

    if (!res.ok) {
      const errText = await res.text().catch(() => res.statusText);
      return `API Error (${res.status}): ${errText}`;
    }

    const json = await res.json();
    const text =
      json?.outputs?.[0]?.text ??
      json?.candidates?.[0]?.content?.parts?.[0]?.text ??
      json?.text ??
      json?.output;

    return typeof text === 'string' && text.trim()
      ? text.trim()
      : `আপনার প্রশ্ন ("${query}") গ্রহণ করা হয়েছে।`;
  } catch (err) {
    return `Fetch error: ${err instanceof Error ? err.message : String(err)}`;
  }
}
