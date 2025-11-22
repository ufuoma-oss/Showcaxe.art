
import { GoogleGenAI } from "@google/genai";
import { BrandProfile, ChatMessage, ImageAspectRatio, ImageResolution } from "../types";

// Helper to get a fresh AI instance with the latest key
const getAI = () => new GoogleGenAI({ apiKey: process.env.API_KEY });

// Helper for delays
const wait = (ms: number) => new Promise(resolve => setTimeout(resolve, ms));

export const fileToGenerativePart = async (file: File): Promise<{ data: string; mimeType: string }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = reader.result as string;
      const base64Data = base64String.split(',')[1];
      resolve({
        data: base64Data,
        mimeType: file.type,
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

// --- STRICT 2K ENFORCEMENT HELPER ---
// This ensures no "8k" or "4k" prompt text ever reaches the model,
// forcing the internal logic to align with the 2K default.
const enforce2KConstraint = (text: string): string => {
  return text
    .replace(/\b8k\b/gi, '2k')
    .replace(/\b4k\b/gi, '2k')
    .replace(/\b16k\b/gi, '2k')
    .replace(/ultra[- ]?hd/gi, 'High-Definition')
    .replace(/uhd/gi, 'HD')
    .replace(/8k resolution/gi, 'high quality')
    .replace(/4k resolution/gi, 'high quality');
};

// Helper to check for permission errors
const isPermissionError = (err: any): boolean => {
    return err.status === 403 || err.message?.includes('403') || JSON.stringify(err).includes('PERMISSION_DENIED');
};

/**
 * CHAT: Gemini 3.0 Pro Preview (Creative Director Persona)
 */
export const sendChatMessage = async (
  history: ChatMessage[],
  newMessage: string,
  brand: BrandProfile,
  attachments?: { data: string; mimeType: string }[],
  isComplex: boolean = true
): Promise<string> => {
  
  const ai = getAI();
  // Using Gemini 3.0 Pro for high-level reasoning and text tasks
  const modelName = 'gemini-3-pro-preview';
  
  const systemInstruction = `
    ROLE: You are the Creative Director for "${brand.name}" (Industry: ${brand.industry}).
    
    STRICT RULES:
    1. **NO PROMPT DUMPING:** NEVER output the raw image prompt or technical parameters to the user.
    2. **RESOLUTION:** The studio standard is **2K**. Never mention, suggest, or ask for 8K or 4K.
    3. **ACTION ONLY:** Do not discuss plans. Do not ask for confirmation. Do not say "I will generate...". Execute the request immediately.
    4. **BRAND GUARD:** Strictly enforce the brand tone: "${brand.tone}".
    
    TASKS:
    - If the user asks for a visual change, confirm it minimally.
    - **Poster Translate (Text Only):** If asked to *extract* text or *write* copy:
      1. Extract facts.
      2. Rewrite completely into the "${brand.tone}" marketing voice.
    
    Output Style: Minimalist, bold, no-nonsense.
  `;

  const parts: any[] = [];
  
  if (attachments && attachments.length > 0) {
    attachments.forEach(att => {
      parts.push({
        inlineData: {
          mimeType: att.mimeType,
          data: att.data
        }
      });
    });
  }
  
  parts.push({ text: enforce2KConstraint(newMessage) });

  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: {
        role: 'user',
        parts: parts
      },
      config: {
        systemInstruction: systemInstruction,
        thinkingConfig: { thinkingBudget: 1024 }
      }
    });

    return response.text || "Processing request.";
  } catch (e) {
    console.error("Chat generation failed:", e);
    if (isPermissionError(e)) throw e;
    throw e; 
  }
};

/**
 * IMAGE GENERATION: STRICT PRO MODEL ONLY (4-STAGE RETRY)
 * attempts: Pro 2K -> Pro 2K (Retry) -> Pro 1K -> Pro 1K (Retry)
 * NEVER falls back to Flash.
 */
export const generateProductImage = async (
  prompt: string,
  aspectRatio: ImageAspectRatio = ImageAspectRatio.PORTRAIT,
  resolution: ImageResolution = ImageResolution.R2K, // Default 2K
  referenceImages?: { data: string; mimeType: string }[],
  brandName: string = ''
): Promise<string | null> => {
  const ai = getAI();
  
  // STRICT 2K ENFORCEMENT: Sanitize prompt to remove any user/system requests for 8k/4k
  const safePrompt = enforce2KConstraint(prompt);
  const lowerPrompt = safePrompt.toLowerCase();
  
  const isMarketing = lowerPrompt.match(/(flyer|poster|banner|advert|card|brochure|leaflet|text|font|typography|sale|layout|design|campaign|headline)/);
  const isTranslation = lowerPrompt.includes('translate') || lowerPrompt.includes('convert') || lowerPrompt.includes('language') || lowerPrompt.includes('rewrite');
  const isInterior = lowerPrompt.includes('room') || lowerPrompt.includes('furniture') || lowerPrompt.includes('decor') || lowerPrompt.includes('interior') || lowerPrompt.includes('living') || lowerPrompt.includes('office');

  let artDirection = '';
  let negativePrompt = '';

  if (isTranslation && referenceImages && referenceImages.length > 0) {
    // VISUAL TRANSLATION MODE
    artDirection = `
    - TASK: VISUAL TRANSLATION & LOCALIZATION (FULL BLEED).
    - QUALITY: 2K Resolution Standard. High-Fidelity.
    - CONCEPT: High-End, Attractive, Enticing.
    - SOURCE: Recreate the provided reference image(s) with high fidelity but upgraded aesthetics.
    - PRODUCT INTEGRITY: The product image, its logo, and its specific packaging branding must remain INTACT and UNCHANGED. Do NOT replace the product's logo.
    - TEXT: Translate all foreign marketing text (e.g., Chinese) to clear, professional ENGLISH.
    - LAYOUT: Minimalist, Editorial, Elegant. Use negative space effectively. No white borders.
    - TYPOGRAPHY: Sophisticated, balanced, and legible. No random bold text.
    - TONE: Adapt the translated text to fit the brand voice of "${brandName}".
    - GOAL: Make it look like a premium global ad campaign.
    `;
    negativePrompt = "border, frame, white margin, padding, mockup, 3d render of paper, blurry, low quality, gibberish text, typos, wrong product, different layout, distorted details, chinese text, foreign characters, messy, watermark, changed logo, different brand name, cheap, cluttered, ugly font";
  } else if (isMarketing) {
    // FLYER/POSTER MODE: GEN Z / MILLENNIAL HYBRID
    artDirection = `
    - TASK: Create a TREND-WORTHY, HIGH-IMPACT MARKETING FLYER.
    - QUALITY: 2K Resolution Standard. Sharp.
    - AESTHETIC: Gen-Z bold meets Millennial polish. Kinetic typography, streetwear aesthetics, high-fashion editorial vibes.
    - COMPOSITION: **STRICT FULL BLEED**. The image must go edge-to-edge. **ABSOLUTELY NO BORDERS**, no frames, no white margins, no 3D paper mockups.
    - TYPOGRAPHY: Big, bold, expressive, yet strictly readable. Admirable font choices (Swiss Design or Experimental).
    - VIBE: Catchy, Not Dull. Use dynamic angles, interesting cropping, or vibrant contrast.
    - SUBJECT: The product is the star, integrated seamlessly into the graphic environment.
    - BACKGROUND: Blended, atmospheric, or solid abstract. No isolated white backgrounds unless requested.
    - HUMANS: Only if explicitly requested. If present, MUST be Black/Melanin-rich (Stylish, authentic).
    - BRANDING: Consistent with "${brandName}".
    `;
    negativePrompt = "border, white frame, margin, white background, mockup, 3d render of paper, dull, boring, corporate, clutter, messy text, unreadable font, chaotic, low resolution, cheap, cheesy, clip art, old design, template look";
  } else if (isInterior) {
    // INTERIOR DESIGN MODE
    artDirection = `
    - TYPE: Professional Interior Photography / Architectural Digest Style.
    - QUALITY: 2K Resolution Standard. Photorealistic.
    - CONTENT: Focus strictly on the room, furniture, and decor as described.
    - HUMANS: DO NOT GENERATE HUMANS unless explicitly asked. The room should be empty or lived-in but currently unoccupied.
    - LIGHTING: Natural, Cinematic, or as described.
    - STYLE: Modern, Clean, or strictly as requested by the user.
    `;
    negativePrompt = "humans, people, models, men, women, children, animals (unless asked), messy, clutter, low resolution, distorted furniture, cartoon, illustration, bad perspective";
  } else {
    // PHOTOSHOOT / GENERAL MODE
    // Neutral stance: Do not force props unless requested.
    artDirection = `
    - TYPE: High-End Commercial Photography / Product Visualization.
    - QUALITY: 2K Resolution Standard.
    - DIRECTIVE: Follow the user's prompt EXACTLY. 
    - NEUTRALITY: Do not add studio props (lamps, plants, podiums) unless the user asks for them or the scene requires them for realism.
    - LIGHTING: Professional. Adapt to the scene (Studio vs Natural vs Neon).
    - HUMANS: Only if requested. If present, MUST be Black/Melanin-rich (Modern styling).
    - REFERENCE: If reference images are provided, use them as the primary source for the product/subject.
    - BRANDING: If a logo is provided in the reference, preserve it.
    - AVOID: Rustic/Rural/Traditional settings unless requested. No tribal patterns unless requested.
    `;
    negativePrompt = "blur, bokeh, out of focus, low quality, noisy, grain, distorted, bad anatomy, illustration, painting, drawing, 3d render, cartoon, traditional village, poverty, rustic, hut, tribal patterns, white people, extra props, unwanted furniture";
  }
  
  const enhancedPrompt = `
    PROMPT: ${safePrompt}
    
    ART DIRECTION (MANDATORY):
    ${artDirection}

    NEGATIVE PROMPT (AVOID):
    ${negativePrompt}
  `;

  const parts: any[] = [];
  
  if (referenceImages && referenceImages.length > 0) {
      referenceImages.forEach(img => {
        parts.push({
          inlineData: {
            mimeType: img.mimeType,
            data: img.data
          }
        });
      });
      parts.push({ text: "Use the images above as reference. If they contain a product or logo, preserve its identity. " + enhancedPrompt });
  } else {
      parts.push({ text: enhancedPrompt });
  }

  const modelName = 'gemini-3-pro-image-preview';

  // --- ATTEMPT 1: Pro Model @ 2K ---
  try {
    const response = await ai.models.generateContent({
      model: modelName,
      contents: { parts: parts },
      config: { imageConfig: { aspectRatio: aspectRatio, imageSize: resolution } }
    });
    if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
        }
    }
  } catch (err: any) {
    if (isPermissionError(err)) throw err;
    console.warn(`Attempt 1 (Pro ${resolution}) failed. Retrying...`, err);
    await wait(1000); // Short delay for transient errors
  }

  // --- ATTEMPT 2: Pro Model @ 2K (Retry) ---
  try {
    console.log("Retrying Pro Model @ 2K...");
    const response = await ai.models.generateContent({
      model: modelName,
      contents: { parts: parts },
      config: { imageConfig: { aspectRatio: aspectRatio, imageSize: resolution } }
    });
    if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
        }
    }
  } catch (err: any) {
    if (isPermissionError(err)) throw err;
    console.warn(`Attempt 2 (Pro ${resolution}) failed. Falling back to 1K...`, err);
  }

  // --- ATTEMPT 3: Pro Model @ 1K (Stability Fallback) ---
  if (resolution !== ImageResolution.R1K) {
     try {
        const response = await ai.models.generateContent({
            model: modelName,
            contents: { parts: parts },
            config: { imageConfig: { aspectRatio: aspectRatio, imageSize: '1K' } }
        });
        if (response.candidates?.[0]?.content?.parts) {
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
            }
        }
    } catch (err: any) {
        if (isPermissionError(err)) throw err;
        console.warn("Attempt 3 (Pro 1K) failed. Retrying...", err);
        await wait(1000);
    }

    // --- ATTEMPT 4: Pro Model @ 1K (Retry) ---
    try {
        console.log("Retrying Pro Model @ 1K...");
        const response = await ai.models.generateContent({
            model: modelName,
            contents: { parts: parts },
            config: { imageConfig: { aspectRatio: aspectRatio, imageSize: '1K' } }
        });
        if (response.candidates?.[0]?.content?.parts) {
            for (const part of response.candidates[0].content.parts) {
                if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
            }
        }
    } catch (err: any) {
        if (isPermissionError(err)) throw err;
        console.error("All Pro attempts failed.", err);
    }
  }
  
  return null;
};

/**
 * IMAGE EDITING: STRICT PRO MODEL ONLY (4-STAGE RETRY)
 * attempts: Pro 2K -> Pro 2K (Retry) -> Pro 1K -> Pro 1K (Retry)
 * NEVER falls back to Flash.
 */
export const editProductImage = async (
  imageBase64: string,
  mimeType: string,
  prompt: string,
  aspectRatio: ImageAspectRatio = ImageAspectRatio.PORTRAIT
): Promise<string | null> => {
  const ai = getAI();
  const safePrompt = enforce2KConstraint(prompt);
  
  const systemPrompt = `
  TASK: Modify the provided image based on this instruction: "${safePrompt}".
  
  GUIDELINES: 
  - CONSISTENCY: Preserve the core identity, branding, and product details of the original image unless asked to change them.
  - QUALITY: 2K Resolution Standard. Maintain high details.
  - FORMAT: Full bleed, no borders.
  - HUMANS: If people/models are generated, they MUST be Black/Melanin-rich (Modern styling). Do not generate humans if not needed.
  - STYLE: Modern, Professional, Clean.
  - NEUTRALITY: Do not add random elements. Only add what is asked.
  `;

  const parts = [
    {
      inlineData: {
        data: imageBase64,
        mimeType: mimeType
      }
    },
    { text: systemPrompt }
  ];

  const modelName = 'gemini-3-pro-image-preview';

  // --- ATTEMPT 1: Pro Model @ 2K ---
  try {
      const response = await ai.models.generateContent({
        model: modelName,
        contents: { parts: parts },
        config: { imageConfig: { aspectRatio: aspectRatio, imageSize: '2K' } }
      });

      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
  } catch (err: any) {
      if (isPermissionError(err)) throw err;
      console.warn("Edit Attempt 1 (Pro 2K) failed. Retrying...", err);
      await wait(1000);
  }

  // --- ATTEMPT 2: Pro Model @ 2K (Retry) ---
  try {
      console.log("Retrying Edit Pro @ 2K...");
      const response = await ai.models.generateContent({
        model: modelName,
        contents: { parts: parts },
        config: { imageConfig: { aspectRatio: aspectRatio, imageSize: '2K' } }
      });

      if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
          if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
  } catch (err: any) {
      if (isPermissionError(err)) throw err;
      console.warn("Edit Attempt 2 (Pro 2K) failed. Falling back to 1K...", err);
  }

  // --- ATTEMPT 3: Pro Model @ 1K ---
  try {
    const response = await ai.models.generateContent({
        model: modelName,
        contents: { parts: parts },
        config: { imageConfig: { aspectRatio: aspectRatio, imageSize: '1K' } }
    });
    if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
        }
    }
  } catch (err: any) {
      if (isPermissionError(err)) throw err;
      console.warn("Edit Attempt 3 (Pro 1K) failed. Retrying...", err);
      await wait(1000);
  }

   // --- ATTEMPT 4: Pro Model @ 1K (Retry) ---
  try {
    console.log("Retrying Edit Pro @ 1K...");
    const response = await ai.models.generateContent({
        model: modelName,
        contents: { parts: parts },
        config: { imageConfig: { aspectRatio: aspectRatio, imageSize: '1K' } }
    });
    if (response.candidates?.[0]?.content?.parts) {
        for (const part of response.candidates[0].content.parts) {
            if (part.inlineData) return `data:image/png;base64,${part.inlineData.data}`;
        }
    }
  } catch (err: any) {
      if (isPermissionError(err)) throw err;
      console.error("All Edit attempts failed.", err);
  }

  return null;
};
