
module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      error: "Method not allowed"
    });
  }

  try {
    const { prompt } = req.body || {};

    if (typeof prompt !== "string" || !prompt.trim()) {
      return res.status(400).json({
        success: false,
        error: "Please describe the image you want."
      });
    }

    if (prompt.trim().length > 2000) {
      return res.status(400).json({
        success: false,
        error: "Image prompt is too long."
      });
    }

    const apiToken = process.env.CLOUDFLARE_API_TOKEN;
    const accountId = process.env.CLOUDFLARE_ACCOUNT_ID;
const geminiApiKey = process.env.GEMINI_API_KEY;
    if (!apiToken || !accountId || !geminiApiKey) {
      return res.status(500).json({
        success: false,
        error: "Cloudflare image generation is not configured."
      });
    }


let imagePrompt = prompt.trim();

try {
  const translationResponse = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${geminiApiKey}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      signal: AbortSignal.timeout(12000),
      body: JSON.stringify({
        contents: [{
          parts: [{
            text:
              

  "You are Nexora AI's image prompt translator. " +
"Translate the user's request into a precise English prompt. " +
"In Hausa, 'yaro' means boy, 'yarinya' means girl, " +
"'karamin yaro' means young boy, and 'fararen kaya' means white clothes. " +
"If the user requests a boy, the image MUST show a boy, never a girl. " +
"If the user requests a girl, the image MUST show a girl, never a boy. " +
"Preserve the requested age, gender, clothing, colors, number of people, action, and background. " +
"Do not infer anime, cartoon, chibi, or illustration from the Hausa verb 'zana' alone. " +
"If the user says 'ba anime ba', 'kamannin mutum na yau da kullum', 'hoton gaske', 'realistic', or 'photorealistic', request a photorealistic image of a real-looking human, not an illustration. " +
"Only use anime, cartoon, chibi, or illustration when the user explicitly requests that style. " +
"If the user requests white clothes, explicitly specify white clothing. " +

"Unless the user explicitly requests anime, cartoon, chibi, or another stylized art style, use realistic human proportions and natural facial features. " +
"For human subjects, use realistic human proportions: a normally sized head, natural face, anatomically proportionate body, realistic hands and legs. Avoid oversized heads, tiny bodies, chibi, caricature, and toy-like proportions. " +
"If the user asks for a realistic image, generate a photorealistic image rather than a cartoon or illustration. " +
"If the user requests white clothes, keep all visible clothing white and do not add contrasting garments unless requested. " +
              
"Never replace the main subject or add unrelated people. " +
"Return only the final English image prompt. " +
"User request: " + prompt.trim()
            
          }]
        }],
        generationConfig: {
          temperature: 0.2
        }
      })
    }
  );

  if (translationResponse.ok) {
    const translationData = await translationResponse.json();

    const translatedPrompt =
      translationData.candidates?.[0]?.content?.parts
        ?.map(part => part.text || "")
        .join("")
        .trim();

    if (translatedPrompt) {
      imagePrompt = translatedPrompt;
    }
  } else {
    console.error(
      "Gemini translation unavailable:",
      translationResponse.status
    );
  }
} catch (error) {
  console.error("Gemini translation timed out or failed:", error.message);
}
    

 // Preserve the requested subject and clothing.
const originalPrompt = prompt.trim();
const imageConstraints = [];

if (/\byaro\b|\byaran\b|\bboy\b|\byoung boy\b/i.test(originalPrompt)) {
  imageConstraints.push(

let imagePrompt = "";

try {
  const translationResponse = await fetch(
    `https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent?key=${geminiApiKey}`,
    {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      signal: AbortSignal.timeout(25000),
      body: JSON.stringify({
        contents: [{
          parts: [{
            text:
              "You are Nexora AI's expert image prompt translator. " +
              "Translate the user's request into a detailed, precise English image prompt. " +
              "Understand Hausa and English correctly. " +
              "Preserve the exact subject, age, gender, number of people, clothing, colors, objects, action, pose, background, setting and requested style. " +
              "Hausa meanings: yaro means boy, yarinya means girl, karamin yaro means young boy, fararen kaya means white clothes. " +
              "Never change a requested boy into a girl or a girl into a boy. " +
              "Do not change the requested clothing or colors. " +
              "If white clothes are requested, all visible clothing must be white. " +
              "Use photorealistic style and natural human proportions unless another style is explicitly requested. " +
              "Do not interpret the Hausa word zana alone as a request for anime or cartoon. " +
              "Only use anime, cartoon, illustration or other stylized art when explicitly requested. " +
              "Do not add unrelated people, objects, text, logos or details. " +
              "Do not remove any important detail from the user's request. " +
              "Return only the final English image prompt, without explanations. " +
              "User request: " + prompt.trim()
          }]
        }],
        generationConfig: {
          temperature: 0.1
        }
      })
    }
  );

  if (!translationResponse.ok) {
    const errorText = await translationResponse.text();

    console.error("Gemini translation error:", errorText);

    return res.status(502).json({
      success: false,
      error: "Image prompt translation failed. Please try again."
    });
  }

  const translationData = await translationResponse.json();

  const translatedPrompt =
    translationData.candidates?.[0]?.content?.parts
      ?.map(part => part.text || "")
      .join("")
      .trim();

  if (!translatedPrompt) {
    console.error("Gemini returned an empty translation.");

    return res.status(502).json({
      success: false,
      error: "Could not understand the image description. Please try again."
    });
  }

  imagePrompt = translatedPrompt;

} catch (error) {
  console.error("Gemini translation failed:", error.message);

  return res.status(502).json({
    success: false,
    error: "Image prompt translation failed. Please try again."
  });
}
  
    

    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiToken}`,
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
  
prompt: imagePrompt,
steps: 8
          
})
      }
    );

    const contentType = response.headers.get("content-type") || "";

    if (!response.ok) {
      const errorText = await response.text();

      console.error(
        "Cloudflare image API error:",
        response.status,
        errorText
      );

      return res.status(502).json({
        success: false,
        error: `Cloudflare image API error (${response.status}). Check the Vercel logs.`
      });
    }

    let imageBuffer;
    let mimeType = "image/png";

    if (contentType.includes("application/json")) {
      const data = await response.json();

      const imageData = data?.result?.image;

      if (!data.success || !imageData) {
        console.error("Cloudflare returned no image.");
        return res.status(502).json({
          success: false,
          error: "No image was returned. Please try again."
        });
      }

      imageBuffer = Buffer.from(imageData, "base64");
    } else {
      imageBuffer = Buffer.from(await response.arrayBuffer());

      if (contentType.startsWith("image/")) {
        mimeType = contentType.split(";")[0];
      }
    }

    if (!imageBuffer || imageBuffer.length === 0) {
      return res.status(502).json({
        success: false,
        error: "The generated image was empty."
      });
    }

    return res.status(200).json({
      success: true,
      image: `data:${mimeType};base64,${imageBuffer.toString("base64")}`,
      message: "Image generated successfully."
    });
  } catch (error) {
    console.error("Nexora image generation error:", error);

    return res.status(500).json({
      success: false,
      error: "An unexpected error occurred while generating the image."
    });
  }
};
