export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const corsHeaders = {
      "Access-Control-Allow-Origin": "*",
      "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
      "Access-Control-Allow-Headers": "Content-Type"
    };

    if (request.method === "OPTIONS") {
      return new Response(null, { status: 204, headers: corsHeaders });
    }

    // 1. Google Maps APIキー設定配信エンドポイント
    if (url.pathname === "/api/config" && request.method === "GET") {
      return new Response(
        JSON.stringify({
          googleMapsApiKey: env.GOOGLE_MAPS_API_KEY || ""
        }),
        {
          status: 200,
          headers: {
            "Content-Type": "application/json; charset=utf-8",
            "Cache-Control": "no-store",
            ...corsHeaders
          }
        }
      );
    }

    // 2. Gemini API プロキシエンドポイント（画像判定・全国自治体ルール検索用）
    if (url.pathname === "/api/gemini" && request.method === "POST") {
      if (!env.GEMINI_API_KEY) {
        return new Response(
          JSON.stringify({ error: "GEMINI_API_KEY is not configured" }),
          {
            status: 503,
            headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders }
          }
        );
      }

      try {
        const bodyText = await request.text();
        const models = ["gemini-2.5-flash", "gemini-2.0-flash"];
        let lastResponse = null;

        for (const model of models) {
          const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent?key=${encodeURIComponent(env.GEMINI_API_KEY)}`;
          const res = await fetch(geminiUrl, {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: bodyText
          });

          if (res.ok) {
            const data = await res.text();
            return new Response(data, {
              status: 200,
              headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders }
            });
          }
          lastResponse = res;
        }

        const errText = lastResponse ? await lastResponse.text() : "Upstream Gemini error";
        return new Response(errText, {
          status: lastResponse ? lastResponse.status : 502,
          headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders }
        });
      } catch (err) {
        return new Response(
          JSON.stringify({ error: err.message || "Worker proxy error" }),
          {
            status: 500,
            headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders }
          }
        );
      }
    }

    // 3. Google Routes API プロキシエンドポイント（施設ルート案内用）
    if (url.pathname === "/api/routes" && request.method === "POST") {
      if (!env.GOOGLE_MAPS_API_KEY) {
        return new Response(
          JSON.stringify({ error: "GOOGLE_MAPS_API_KEY is not configured" }),
          {
            status: 503,
            headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders }
          }
        );
      }

      try {
        const { origin, destination } = await request.json();
        const routesRes = await fetch("https://routes.googleapis.com/directions/v2:computeRoutes", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "X-Goog-Api-Key": env.GOOGLE_MAPS_API_KEY,
            "X-Goog-FieldMask": "routes.duration,routes.distanceMeters,routes.polyline.encodedPolyline"
          },
          body: JSON.stringify({
            origin: {
              location: { latLng: { latitude: origin.lat, longitude: origin.lng } }
            },
            destination: {
              location: { latLng: { latitude: destination.lat, longitude: destination.lng } }
            },
            travelMode: "DRIVE",
            routingPreference: "TRAFFIC_UNAWARE",
            languageCode: "ja"
          })
        });

        const routesData = await routesRes.text();
        return new Response(routesData, {
          status: routesRes.status,
          headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders }
        });
      } catch (err) {
        return new Response(
          JSON.stringify({ error: err.message || "Routes API proxy error" }),
          {
            status: 500,
            headers: { "Content-Type": "application/json; charset=utf-8", ...corsHeaders }
          }
        );
      }
    }

    // 4. public フォルダ内の静的ファイル配信 (public/index.html など)
    if (env.ASSETS) {
      return env.ASSETS.fetch(request);
    }

    return new Response("Not Found", { status: 404 });
  }
};
