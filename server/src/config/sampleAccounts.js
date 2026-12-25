export const SAMPLE_CUSTOMERS = [
  ["Aarav Mehta", "aarav.mehta.gj01", "Ahmedabad"],
  ["Ananya Iyer", "ananya.iyer.blr", "Bengaluru"],
  ["Vivaan Shah", "vivaan.shah.surat", "Surat"],
  ["Diya Kapoor", "diya.kapoor.delhi", "New Delhi"],
  ["Ishaan Joshi", "ishaan.joshi.pune", "Pune"],
  ["Saanvi Reddy", "saanvi.reddy.blr", "Bengaluru"],
  ["Kabir Malhotra", "kabir.malhotra.ndls", "New Delhi"],
  ["Meera Nair", "meera.nair.mum", "Mumbai"],
  ["Rohan Deshmukh", "rohan.deshmukh.pn", "Pune"],
  ["Anika Patel", "anika.patel.amd", "Ahmedabad"],
  ["Aditya Verma", "aditya.verma.drives", "New Delhi"],
  ["Kiara Fernandes", "kiara.fernandes.mum", "Mumbai"],
  ["Yash Trivedi", "yash.trivedi.st", "Surat"],
  ["Nisha Menon", "nisha.menon.travels", "Bengaluru"],
  ["Arjun Chauhan", "arjun.chauhan.amd", "Ahmedabad"],
  ["Tanvi Kulkarni", "tanvi.kulkarni.pn", "Pune"],
  ["Dev Bhatt", "dev.bhatt.surat", "Surat"],
  ["Riya Sengupta", "riya.sengupta.mum", "Mumbai"],
  ["Manav Arora", "manav.arora.delhi", "New Delhi"],
  ["Pooja Parmar", "pooja.parmar.amd", "Ahmedabad"],
].map(([name, user, city]) => ({ name, email: `${user}@gmail.com`, city }));

export const SAMPLE_DRIVERS = [
  ["Hitesh Vaghela", "hitesh.vaghela.wheels"],
  ["Sandeep Pawar", "sandeep.pawar.wheels"],
  ["Imran Shaikh", "imran.shaikh.wheels"],
  ["Gopal Yadav", "gopal.yadav.wheels"],
  ["Mahesh Solanki", "mahesh.solanki.wheels"],
  ["Jignesh Rabari", "jignesh.rabari.wheels"],
  ["Farhan Mansuri", "farhan.mansuri.wheels"],
  ["Ramesh Chauhan", "ramesh.chauhan.wheels"],
  ["Vikas Yadav", "vikas.yadav.wheels"],
  ["Nilesh Makwana", "nilesh.makwana.wheels"],
].map(([name, user]) => ({ name, email: `${user}@gmail.com` }));

const blocked = new Set([...SAMPLE_CUSTOMERS, ...SAMPLE_DRIVERS].map((p) => p.email));
export function isSampleEmail(email) {
  return blocked.has(String(email).trim().toLowerCase());
}
