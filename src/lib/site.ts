export const site = {
  name: "DropLens",
  by: "Talha Labs",
  byUrl: "https://talha-labs.pages.dev",
  productUrl: "https://talha-labs.pages.dev/products/droplens",
  email: "talhabinsalehasif32@gmail.com",
  whatsapp: "8801700547094",
  price: "$5 / month",
  trialDays: 7,
};
export const waLink = (text: string) => `https://wa.me/${site.whatsapp}?text=${encodeURIComponent(text)}`;
