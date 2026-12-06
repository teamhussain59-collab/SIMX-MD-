const json = async (url, options = {}) => {
  const response = await fetch(url, { ...options, headers: { accept: 'application/json', ...(options.headers || {}) } });
  if (!response.ok) throw new Error(`API returned ${response.status}`);
  return response.json();
};

export async function weather(city) {
  const data = await json(`https://wttr.in/${encodeURIComponent(city)}?format=j1`);
  const current = data.current_condition?.[0];
  if (!current) throw new Error('Weather not found.');
  return `Weather in ${city}: ${current.weatherDesc?.[0]?.value || 'Unknown'}, ${current.temp_C}°C, feels like ${current.FeelsLikeC}°C, humidity ${current.humidity}%.`;
}

export async function wikipedia(query) {
  const data = await json(`https://en.wikipedia.org/api/rest_v1/page/summary/${encodeURIComponent(query.replaceAll(' ', '_'))}`);
  if (data.type === 'https://mediawiki.org/wiki/HyperSwitch/errors/not_found') throw new Error('Wikipedia page not found.');
  return `${data.title}: ${data.extract || 'No summary available.'}\n${data.content_urls?.desktop?.page || ''}`.trim();
}

export async function country(name) {
  const rows = await json(`https://restcountries.com/v3.1/name/${encodeURIComponent(name)}`);
  const c = rows[0];
  return `${c.name?.common}: capital ${c.capital?.[0] || 'N/A'}, region ${c.region || 'N/A'}, population ${Number(c.population || 0).toLocaleString()}, timezone ${c.timezones?.[0] || 'N/A'}.`;
}

export async function prayer(city, countryName) {
  const data = await json(`https://api.aladhan.com/v1/timingsByCity?city=${encodeURIComponent(city)}&country=${encodeURIComponent(countryName)}&method=2`);
  const t = data.data?.timings;
  if (!t) throw new Error('Prayer times not found.');
  return `Prayer times for ${city}: Fajr ${t.Fajr}, Dhuhr ${t.Dhuhr}, Asr ${t.Asr}, Maghrib ${t.Maghrib}, Isha ${t.Isha}.`;
}

export async function translate(text, target = 'en') {
  const url = `https://api.mymemory.translated.net/get?q=${encodeURIComponent(text)}&langpair=auto|${encodeURIComponent(target)}`;
  const data = await json(url);
  return data.responseData?.translatedText || 'Translation unavailable.';
}

export async function define(word) {
  const rows = await json(`https://api.dictionaryapi.dev/api/v2/entries/en/${encodeURIComponent(word)}`);
  const meaning = rows[0]?.meanings?.[0];
  return `${rows[0]?.word}: ${meaning?.partOfSpeech || 'word'} — ${meaning?.definitions?.[0]?.definition || 'No definition found.'}`;
}

export async function joke() {
  const data = await json('https://official-joke-api.appspot.com/random_joke');
  return `${data.setup}\n${data.punchline}`;
}

export async function quote() {
  const data = await json('https://api.quotable.io/random');
  return `“${data.content}” — ${data.author}`;
}

export async function advice() {
  const data = await json('https://api.adviceslip.com/advice');
  return data.slip?.advice || 'No advice available.';
}

export async function githubLookup(name) {
  const data = await json(`https://api.github.com/users/${encodeURIComponent(name)}`);
  return `${data.login}: ${data.bio || 'No bio'}\nRepos: ${data.public_repos}, followers: ${data.followers}\n${data.html_url}`;
}

export async function shortUrl(url) {
  const response = await fetch(`https://is.gd/create.php?format=simple&url=${encodeURIComponent(url)}`);
  if (!response.ok) throw new Error(`Shortener returned ${response.status}`);
  return response.text();
}

export async function askOllama(prompt, { baseUrl = 'http://127.0.0.1:11434', model = 'llama3.2' } = {}) {
  const response = await fetch(`${baseUrl.replace(/\/$/, '')}/api/generate`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ model, prompt, stream: false })
  });
  if (!response.ok) throw new Error(`Ollama returned ${response.status}`);
  const data = await response.json();
  return data.response || 'AI returned no text.';
}
