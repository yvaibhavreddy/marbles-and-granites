// One-time seed of starter content so the site isn't empty on first run.
// Safe to re-run: it only inserts when the tables are empty.
const db = require('./index');

const materialCount = db.prepare('SELECT COUNT(*) AS n FROM materials').get().n;

if (materialCount === 0) {
  const insertMaterial = db.prepare(`
    INSERT INTO materials (name, category, origin, description, image_url, featured, sort_order)
    VALUES (@name, @category, @origin, @description, @image_url, @featured, @sort_order)
  `);

const materials = [
    { name: 'Rajasthan White Marble', category: 'marble', origin: 'Rajasthan, India', description: 'Classic white marble with soft grey veining, popular for flooring and temple work.', image_url: 'https://images.unsplash.com/photo-1604014237800-1c9102c219da?w=600&q=80', featured: 1, sort_order: 1 },
    { name: 'Italian Statuario Marble', category: 'marble', origin: 'Carrara, Italy', description: 'Premium imported marble with bold, dramatic veining for feature walls and countertops.', image_url: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=600&q=80', featured: 1, sort_order: 2 },
    { name: 'Black Galaxy Granite', category: 'granite', origin: 'Andhra Pradesh, India', description: 'Deep black granite flecked with copper and gold, a favorite for kitchen counters.', image_url: 'https://images.unsplash.com/photo-1518458028785-8fbcd101ebb9?w=600&q=80', featured: 1, sort_order: 3 },
    { name: 'Tan Brown Granite', category: 'granite', origin: 'Andhra Pradesh, India', description: 'Warm brown granite with fine grain, durable for flooring and cladding.', image_url: 'https://images.unsplash.com/photo-1565182999561-18d7dc61c393?w=600&q=80', featured: 0, sort_order: 4 }
  ];

  const insertMany = db.transaction((rows) => {
    for (const row of rows) insertMaterial.run(row);
  });
  insertMany(materials);
  console.log(`Seeded ${materials.length} materials.`);
} else {
  console.log('Materials table already has data — skipping seed.');
}

const galleryCount = db.prepare('SELECT COUNT(*) AS n FROM gallery').get().n;

if (galleryCount === 0) {
  const insertGallery = db.prepare(`
    INSERT INTO gallery (title, category, image_url, sort_order)
    VALUES (@title, @category, @image_url, @sort_order)
  `);

  const items = [
    { title: 'Statuario marble countertop — JP Nagar', category: 'residential', image_url: 'https://images.unsplash.com/photo-1595526114035-0d45ed16cfbf?w=600&q=80', sort_order: 1 },
    { title: 'Rajasthan white marble flooring — Jayanagar', category: 'residential', image_url: 'https://images.unsplash.com/photo-1604014237800-1c9102c219da?w=600&q=80', sort_order: 2 },
    { title: 'Black Galaxy granite kitchen — HSR Layout', category: 'residential', image_url: 'https://images.unsplash.com/photo-1518458028785-8fbcd101ebb9?w=600&q=80', sort_order: 3 },
    { title: 'Tan Brown granite cladding — office lobby', category: 'commercial', image_url: 'https://images.unsplash.com/photo-1565182999561-18d7dc61c393?w=600&q=80', sort_order: 4 },
    { title: 'Marble mandir flooring — Bannerghatta Rd', category: 'temple', image_url: 'https://images.unsplash.com/photo-1600585152220-90363fe7e115?w=600&q=80', sort_order: 5 },
    { title: 'Granite slab yard — premium stock', category: 'slab', image_url: 'https://images.unsplash.com/photo-1600585154340-be6161a56a0c?w=600&q=80', sort_order: 6 }
  ];

  const insertMany = db.transaction((rows) => {
    for (const row of rows) insertGallery.run(row);
  });
  insertMany(items);
  console.log(`Seeded ${items.length} gallery items.`);
} else {
  console.log('Gallery table already has data — skipping seed.');
}
