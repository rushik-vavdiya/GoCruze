import { State, City } from "country-state-city";
import { ApiError } from "../../utils/ApiError.js";

const POSTAL_API = "https://api.postalpincode.in";

const oldCityNames = {
  Bengaluru: "Bangalore",
  Mysuru: "Mysore",
  Gurugram: "Gurgaon",
  Mangaluru: "Mangalore",
  Belagavi: "Belgaum",
  Kalaburagi: "Gulbarga",
  Vadodara: "Baroda",
  Prayagraj: "Allahabad",
  Puducherry: "Pondicherry",
  Thiruvananthapuram: "Thiruvananthapuram",
};

const savedByPincode = new Map();
const savedByCity = new Map();

function sameText(a, b) {
  return String(a).trim().toLowerCase() === String(b).trim().toLowerCase();
}

async function callPostalApi(path) {
  let response;
  try {
    response = await fetch(POSTAL_API + path, { signal: AbortSignal.timeout(8000) });
  } catch {
    throw new ApiError(503, "Pincode service is not reachable right now. Please type it yourself.");
  }

  if (!response.ok) {
    throw new ApiError(503, "Pincode service is not reachable right now. Please type it yourself.");
  }

  const result = await response.json();
  if (!result[0] || result[0].Status !== "Success") {
    return [];
  }
  return result[0].PostOffice || [];
}

function findState(stateName) {
  const states = State.getStatesOfCountry("IN");
  return states.find((state) => sameText(state.name, stateName));
}

function findCity(state, districtName) {
  const cities = City.getCitiesOfState("IN", state.isoCode);

  let city = cities.find((item) => sameText(item.name, districtName));
  if (city) {
    return city;
  }

  for (const newName of Object.keys(oldCityNames)) {
    if (sameText(oldCityNames[newName], districtName)) {
      city = cities.find((item) => sameText(item.name, newName));
      if (city) {
        return city;
      }
    }
  }
  return null;
}

export async function findPlaceByPincode(pincode) {
  if (!/^\d{6}$/.test(pincode)) {
    throw new ApiError(400, "Pincode must be 6 digits");
  }

  if (savedByPincode.has(pincode)) {
    return savedByPincode.get(pincode);
  }

  const offices = await callPostalApi(`/pincode/${pincode}`);
  if (offices.length === 0) {
    throw new ApiError(404, "No place found for this pincode");
  }

  const first = offices[0];
  const state = findState(first.State);
  const city = state ? findCity(state, first.District) : null;

  const place = {
    pincode,
    country: "India",
    state: state ? state.name : first.State,
    city: city ? city.name : first.District,
    coordinates: city ? [Number(city.longitude), Number(city.latitude)] : null,
    areas: offices.map((office) => office.Name.trim()),
  };

  savedByPincode.set(pincode, place);
  return place;
}

export async function findPincodesByCity(stateName, cityName) {
  const key = `${stateName}-${cityName}`.toLowerCase();
  if (savedByCity.has(key)) {
    return savedByCity.get(key);
  }

  const searchName = oldCityNames[cityName] || cityName;
  const offices = await callPostalApi(`/postoffice/${encodeURIComponent(searchName)}`);

  const matching = offices.filter((office) => {
    const sameState = sameText(office.State, stateName);
    const sameDistrict =
      sameText(office.District, searchName) || sameText(office.District, cityName);
    return sameState && sameDistrict;
  });

  const items = [];
  const seen = new Set();
  for (const office of matching) {
    if (seen.has(office.Pincode)) {
      continue;
    }
    seen.add(office.Pincode);
    items.push({ pincode: office.Pincode, area: office.Name.trim(), type: office.BranchType });
  }
  items.sort((a, b) => a.pincode.localeCompare(b.pincode));

  const head = items.find((item) => item.type === "Head Post Office");
  const result = {
    mainPincode: head ? head.pincode : items[0]?.pincode || "",
    items,
  };

  savedByCity.set(key, result);
  return result;
}
