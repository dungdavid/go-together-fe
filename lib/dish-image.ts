// Food items created through the app often have no photo. Rather than showing
// an empty circle we look the dish name up on Vietnamese Wikipedia, which is
// free, needs no API key and allows browser calls via `origin=*`.
//
// Fuzzy search always returns *something*, so an unguarded result is wrong as
// often as it is right ("Lẩu Sa Pa" matches the article for the Gia Lai
// province). We therefore keep a hit only when the matched article title
// shares a word with the dish name, and let the caller fall back to initials
// otherwise — a missing photo beats a confidently wrong one.

const ENDPOINT = "https://vi.wikipedia.org/w/api.php";

// Words that carry no identifying signal when matching a title to a dish.
const STOP_WORDS = new Set(["món", "ăn", "của", "và", "thị", "xã", "tỉnh", "thành", "phố", "huyện"]);

function meaningfulWords(value: string): Set<string> {
  return new Set(
    value
      .toLowerCase()
      .replace(/[(),.•·–—-]/g, " ")
      .split(/\s+/)
      .filter((word) => word.length >= 2 && !STOP_WORDS.has(word)),
  );
}

function titleMatchesDish(title: string, dishName: string): boolean {
  const titleWords = meaningfulWords(title);
  for (const word of meaningfulWords(dishName)) {
    if (titleWords.has(word)) return true;
  }
  return false;
}

interface WikiPage {
  title?: string;
  thumbnail?: { source?: string };
}

export async function fetchDishImage(dishName: string): Promise<string | null> {
  const name = dishName.trim();
  if (!name) return null;

  const params = new URLSearchParams({
    action: "query",
    format: "json",
    origin: "*",
    prop: "pageimages",
    piprop: "thumbnail",
    pithumbsize: "200",
    generator: "search",
    gsrsearch: name,
    gsrlimit: "1",
  });

  const res = await fetch(`${ENDPOINT}?${params.toString()}`);
  if (!res.ok) return null;

  const body: { query?: { pages?: Record<string, WikiPage> } } = await res.json();
  const page = Object.values(body.query?.pages ?? {})[0];
  if (!page?.thumbnail?.source || !page.title) return null;
  if (!titleMatchesDish(page.title, name)) return null;

  return page.thumbnail.source;
}
