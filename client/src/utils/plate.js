export function cleanPlate(value) {
  return (value || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
}

export function isValidPlate(value) {
  const plate = cleanPlate(value);
  const normal = /^[A-Z]{2}\d{1,2}[A-Z]{0,3}\d{4}$/;
  const bharat = /^\d{2}BH\d{4}[A-Z]{1,2}$/;
  return normal.test(plate) || bharat.test(plate);
}

export function formatPlate(value) {
  const plate = cleanPlate(value);

  const bharat = plate.match(/^(\d{2})(BH)(\d{4})([A-Z]{1,2})$/);
  if (bharat) {
    return bharat.slice(1).join(" ");
  }

  const normal = plate.match(/^([A-Z]{2})(\d{1,2})([A-Z]{0,3})(\d{4})$/);
  if (normal) {
    return normal.slice(1).filter(Boolean).join(" ");
  }

  return plate;
}
