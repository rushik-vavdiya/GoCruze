export const KINDS = ["self", "driver"];
export const KIND_NAMES = {
  self: "Self-drive rental agreement",
  driver: "Driver-assisted rental agreement",
};

function section(heading, points) {
  return { heading, points };
}

export const DEFAULT_TERMS = {
  self: [
    section("Who may drive", [
      "Only the customer named in this agreement may drive the car. Nobody else may drive it unless our office agrees in writing before the trip.",
      "You must be at least 21 years old and hold a driving licence that is valid in India for the whole rental.",
      "You must show the original licence and a government photo ID when the car is handed over.",
    ]),
    section("Handover and return", [
      "You and our team look at the car together and record the meter reading with a photo before you drive, and again at the return.",
      "Report any scratch, dent or missing item before you leave. Damage not recorded at handover is treated as damage during your rental.",
      "Bring the car back on the agreed date, at our office, with all keys, papers and accessories.",
    ]),
    section("Vehicle damage and scratches", [
      "The customer is responsible for the cost of all damage to the car during a self-drive rental, including scratches, dents, broken glass, lights, mirrors, tyres, wheels, interior damage and lost parts or keys.",
      "The cost is the actual repair or replacement bill from an authorised workshop. You may ask to see the estimate and the final bill.",
      "If insurance pays part of a repair, you pay the rest, including the compulsory excess, depreciation and anything the insurer refuses.",
      "Normal wear from careful use is not charged.",
    ]),
    section("Accidents, breakdown and theft", [
      "Stop safely, help anyone who is hurt, call emergency services if needed, and call our office at once.",
      "Report an accident or theft to the police and send us the report. Do not admit fault or settle with anyone without speaking to us.",
      "Do not let an outside workshop repair the car without our approval.",
      "You bear all costs, penalties and claims that insurance does not pay, including loss of use while the car is being repaired, at the car's daily rate.",
      "Insurance cover does not apply if the driver was not allowed to drive, was under the influence of alcohol or drugs, was racing, or broke the law.",
    ]),
    section("Use of the car", [
      "No drinking and driving, racing, off-road driving, towing, carrying goods for hire or dangerous items, or subletting.",
      "No smoking in the car. Do not carry more passengers than the car has seats.",
      "Never take the car outside India. Take it to another state only after telling our office.",
    ]),
    section("Charges and payment", [
      "Rent is paid at our office by cash or online. Per km bookings are billed on the meter reading, never below the minimum charge shown when you booked.",
      "Late return on a daily plan: one extra day's rent for every late day, plus a penalty of half a day's rent for every late day. Late return on a per km plan: a penalty of ₹500 for every late day.",
      "You pay for fuel, tolls, parking, traffic fines and permits. Fines that arrive after the rental are still yours.",
      "Extra cleaning (for example heavy stains, mud or smoke smell) is charged at actual cost.",
    ]),
    section("Cancellation and privacy", [
      "You may cancel in My trips before the trip starts. Money you already paid for a cancelled booking is returned.",
      "We keep your licence, ID, photos and signature only to run the rental, settle claims and meet legal duties.",
      "Indian law applies to this agreement, and courts in the city of the pickup point have jurisdiction.",
    ]),
  ],
  driver: [
    section("The service", [
      "We provide the car with our driver for the dates, pickup time and pickup place in this agreement.",
      "The driver drives. The customer and passengers may not drive the car.",
    ]),
    section("What the driver is responsible for", [
      "Holds a valid driving licence, has been checked by our office, and drives lawfully, sober and with care.",
      "Arrives on time, keeps the car clean and safe, and records the meter reading with a photo at the start and the end.",
      "Refuses any request that is unsafe or against the law, including overloading and speeding.",
      "Traffic fines caused by the driver's own driving are paid by the driver or GoCruze, not by the customer.",
    ]),
    section("Vehicle damage, scratches and accidents", [
      "Damage caused by the driver's driving or parking is not charged to the customer. GoCruze and its insurance deal with it.",
      "The customer pays for damage caused by the customer or their passengers, such as stains, torn seats, broken fittings, burns or damage from doors, luggage or decorations they add, at the actual repair bill.",
      "In an accident or breakdown the driver secures the car, helps anyone hurt, informs the police where required and our office, and we arrange another car or return money for unused days where we cannot.",
      "Personal belongings left in the car are the passengers' own responsibility.",
    ]),
    section("What the customer is responsible for", [
      "Be ready at the pickup place on time and share the live location if you chose to.",
      "Treat the driver with respect, wear seat belts, and do not ask the driver to break traffic rules.",
      "No smoking, alcohol while moving, or carrying illegal or dangerous items. Do not carry more people than the car has seats.",
      "The driver may stop the ride if safety is at risk. No refund is given for a ride stopped for this reason.",
    ]),
    section("Charges and payment", [
      "Rent, and the driver allowance shown when you booked, are paid at our office by cash or online. Per km bookings are billed on the meter reading, never below the minimum charge.",
      "Fuel is paid by the customer. Toll, parking, state permits, and the driver's food and stay on outstation trips are also paid by the customer.",
      "Late finish beyond the booked dates on a daily plan: one extra day's rent for every late day, plus a penalty of half a day's rent. On a per km plan: ₹500 for every late day.",
      "Extra cleaning after the ride is charged at actual cost.",
    ]),
    section("Cancellation and privacy", [
      "You may cancel in My trips before the ride starts. Money you already paid for a cancelled booking is returned.",
      "We keep your details, photos and signature only to run the rental, settle claims and meet legal duties.",
      "Indian law applies to this agreement, and courts in the city of the pickup point have jurisdiction.",
    ]),
  ],
};
