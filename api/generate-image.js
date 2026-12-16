
module.exports = async function handler(req, res) {
  if (req.method !== "POST") {
    return res.status(405).json({
      success: false,
      error: "Method not allowed."
    });
  }

  try {
    const body = req.body || {};
    const originalPrompt =
      typeof body.prompt === "string" ? body.prompt.trim() : "";

    if (!originalPrompt) {
      return res.status(400).json({
        success: false,
        error: "Please describe the image you want."
      });
    }

    if (originalPrompt.length > 2000) {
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
        error: "Image generation is not configured."
      });
    }

    // Translate the original prompt into English.
    const translationResponse = await fetch(
      "https://generativelanguage.googleapis.com/v1beta/models/gemini-3.8-flash:generateContent",
      {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-goog-api-key": geminiApiKey
        },
        signal: AbortSignal.timeout(25000),
        body: JSON.stringify({
          contents: [{
            role: "user",
            parts: [{
              text:
                "You are Nexora AI's expert image prompt translator. " +
                "Understand Hausa and English. Translate the user's request into a precise English image prompt. " +
                "Preserve every requested detail: subject, age, gender, number of people, clothing, colors, objects, action, pose, background, setting and style. " +
                "Hausa meanings: yaro means boy; yarinya means girl; karamin yaro means young boy; fararen kaya means white clothes. " +
                "Never change a boy into a girl or a girl into a boy. " +
                "If white clothes are requested, explicitly specify white clothing. " +
                "The Hausa word zana alone does not mean anime or cartoon. " +
                "Use photorealistic style unless another style is explicitly requested. " +
                "Do not add unrelated people, objects, text or logos. " +
                "Never remove important details from the user's request. " +
                "Return only the final English image prompt.\n\n" +
                "USER REQUEST:\n" + originalPrompt
            }]
          }],
          generationConfig: {
            temperature: 0.1,
            maxOutputTokens: 700
          }
        })
      }
    );

    if (!translationResponse.ok) {
      const errorText = await translationResponse.text();
      console.error("Gemini translation error:", translationResponse.status, errorText);

      return res.status(502).json({
        success: false,
        error: "Image prompt translation failed. Please try again."
      });
    }

    const translationData = await translationResponse.json();

    const imagePrompt = (
      translationData.candidates?.[0]?.content?.parts || []
    )
      .map(part => part.text || "")
      .join("")
      .trim();

    if (!imagePrompt) {
      return res.status(502).json({
        success: false,
        error: "Could not understand the image description. Please try again."
      });
    }

    // Send only the successfully translated prompt to Cloudflare.
    const response = await fetch(
      `https://api.cloudflare.com/client/v4/accounts/${accountId}/ai/run/@cf/black-forest-labs/flux-1-schnell`,
      {
        method: "POST",
        headers: {
          "Authorization": `Bearer ${apiToken}`,
          "Content-Type": "application/json"
        },
        signal: AbortSignal.timeout(60000),
        body: JSON.stringify({
          prompt: imagePrompt,
          steps: 8
        })
      }
    );

    if (!response.ok) {
      const errorText = await response.text();
      console.error("Cloudflare image error:", response.status, errorText);

      return res.status(502).json({
        success: false,
        error: "Cloudflare could not generate the image. Please try again."
      });
    }

    const contentType = response.headers.get("content-type") || "";
    let imageBuffer;
    let mimeType = "image/png";

    if (contentType.includes("application/json")) {
      const data = await response.json();
      const imageData = data?.result?.image;

      if (data.success === false || !imageData) {
        return res.status(502).json({
          success: false,
          error: "No image was returned. Please try again."
        });
      }

      imageBuffer = Buffer.from(imageData, "base64");
    } else if (contentType.startsWith("image/")) {
      imageBuffer = Buffer.from(await response.arrayBuffer());
      mimeType = contentType.split(";")[0];
    } else {
      const errorText = await response.text();
      console.error("Unexpected Cloudflare response:", errorText);

      return res.status(502).json({
        success: false,
        error: "Cloudflare returned an unsupported response."
      });
    }

    if (!imageBuffer || !imageBuffer.length) {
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
    console.error("Nexora image generation error:", error.message);

    const timedOut =
      error.name === "TimeoutError" ||
      error.name === "AbortError";

    return res.status(timedOut ? 504 : 500).json({
      success: false,
      error: timedOut
        ? "Image request timed out. Please try again."
        : "An unexpected error occurred while generating the image."
    });
  }
};
