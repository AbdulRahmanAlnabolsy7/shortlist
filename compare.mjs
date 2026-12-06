import { catalog, themes } from "./catalog.mjs";

function claimGroups(reviews, sentiment) {
  return Object.entries(themes)
    .map(([key, label]) => ({
      key,
      label,
      citations: reviews.filter(review => review[sentiment].includes(key)).map(review => review.id)
    }))
    .filter(group => group.citations.length)
    .sort((a, b) => b.citations.length - a.citations.length || a.label.localeCompare(b.label, "en"));
}

export function compare(ids) {
  if (!Array.isArray(ids) || ids.length < 2 || ids.length > 3 || new Set(ids).size !== ids.length) {
    throw new RangeError("Choose 2 or 3 different products.");
  }
  const products = ids.map(id => {
    const product = catalog.find(item => item.id === id);
    if (!product) throw new RangeError("One of the selected products doesn't exist.");
    return product;
  });
  return {
    products: products.map(product => ({
      ...product,
      reviewCount: product.reviews.length,
      summary: {
        pros: claimGroups(product.reviews, "positive"),
        cons: claimGroups(product.reviews, "negative")
      }
    })),
    notes: {
      method: "Rule-based summary of theme labels supplied with each synthetic review. Each mention links back to the review it came from.",
      scope: "Fictional product specs, prices, and reviews; not purchasing advice."
    }
  };
}
