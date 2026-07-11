import axios from "axios";

export async function getWhetherData(cityName) {
  try {
    const url = `https://wttr.in/${cityName.toLowerCase()}?format=%C+%t`;
    const response = await axios.get(url, { responseType: "text" });
    return JSON.stringify({ cityName, weatherInfo: response.data.trim() });
  } catch (err) {
    return JSON.stringify({ error: `Failed to fetch weather for ${cityName}: ${err.message}` });
  }
}

const API = "https://www.googleapis.com/youtube/v3";

export async function getYouTubeData(pathOrParams) {
  try {
    if (!process.env.YT_API_KEY) {
      return JSON.stringify({ error: "YT_API_KEY environment variable is not set" });
    }
    let path = "search";
    let params = { part: "snippet", maxResults: 5, q: pathOrParams };

    if (typeof pathOrParams === "object" && pathOrParams !== null) {
      if (pathOrParams.path) path = pathOrParams.path;
      params = { ...params, ...pathOrParams };
      delete params.path;
    } else if (typeof pathOrParams === "string" && pathOrParams.includes("=")) {
      const searchParams = new URLSearchParams(pathOrParams);
      for (const [k, v] of searchParams.entries()) {
        params[k] = v;
      }
    }

    const url = new URL(`${API}/${path}`);
    Object.entries({ ...params, key: process.env.YT_API_KEY }).forEach(([k, v]) =>
      url.searchParams.set(k, v),
    );
    const res = await fetch(url);
    const data = await res.json();
    if (!res.ok)
      throw new Error(data?.error?.message || `YouTube API ${res.status}`);
    return JSON.stringify(data);
  } catch (err) {
    return JSON.stringify({ error: `YouTube API Error: ${err.message}` });
  }
}

export async function executeTool(functionName, input) {
  console.log(`  🛠️ [Tool Runner] Executing ${functionName} with input: "${input}"...`);
  switch (functionName) {
    case "getWhetherData":
      return await getWhetherData(input);
    case "getYouTubeData":
      return await getYouTubeData(input);
    default:
      return JSON.stringify({ error: `Unknown function name: ${functionName}` });
  }
}
