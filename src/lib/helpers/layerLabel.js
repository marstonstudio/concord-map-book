// A map's year, and its maker's name when another listed map has the same year
export function layerLabel({ identifier, year, publisherShort }, layers) {
  const shared = layers.some(
    ({ properties: p }) => p.year == year && p.identifier !== identifier,
  );
  return shared && publisherShort ? `${year} ${publisherShort}` : `${year}`;
}
