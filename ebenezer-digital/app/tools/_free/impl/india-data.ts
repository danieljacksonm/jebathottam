/** Static reference data (offline). Bank IFSC prefixes and PIN-code regions. */
export const BANKS: Record<string, string> = {
  SBIN: "State Bank of India", HDFC: "HDFC Bank", ICIC: "ICICI Bank", UTIB: "Axis Bank", KKBK: "Kotak Mahindra Bank", PUNB: "Punjab National Bank", BARB: "Bank of Baroda", CNRB: "Canara Bank", UBIN: "Union Bank of India", BKID: "Bank of India", IOBA: "Indian Overseas Bank", IDIB: "Indian Bank", CBIN: "Central Bank of India", UCBA: "UCO Bank", MAHB: "Bank of Maharashtra", PSIB: "Punjab & Sind Bank", IBKL: "IDBI Bank", YESB: "Yes Bank", INDB: "IndusInd Bank", IDFB: "IDFC First Bank", FDRL: "Federal Bank", KVBL: "Karur Vysya Bank", TMBL: "Tamilnad Mercantile Bank", CIUB: "City Union Bank", SIBL: "South Indian Bank", KARB: "Karnataka Bank", RATN: "RBL Bank", BDBL: "Bandhan Bank", CSBK: "CSB Bank", DCBL: "DCB Bank", DLXB: "Dhanlaxmi Bank", JAKA: "Jammu & Kashmir Bank", NTBL: "Nainital Bank", DBSS: "DBS Bank India", AUBL: "AU Small Finance Bank", ESFB: "Equitas Small Finance Bank", UJVN: "Ujjivan Small Finance Bank", JSFB: "Jana Small Finance Bank", SURY: "Suryoday Small Finance Bank", UTKS: "Utkarsh Small Finance Bank", NESF: "North East Small Finance Bank", PYTM: "Paytm Payments Bank", AIRP: "Airtel Payments Bank", IPOS: "India Post Payments Bank", FINO: "Fino Payments Bank", HSBC: "HSBC", SCBL: "Standard Chartered Bank", CITI: "Citibank", DEUT: "Deutsche Bank", BARC: "Barclays Bank", SRCB: "Saraswat Co-operative Bank", COSB: "Cosmos Co-operative Bank", TJSB: "TJSB Sahakari Bank", SVCB: "SVC Co-operative Bank", ABHY: "Abhyudaya Co-operative Bank", NKGS: "NKGSB Co-operative Bank",
};

const ZONES: Record<string, string> = { "1": "North", "2": "North", "3": "West", "4": "West", "5": "South", "6": "South", "7": "East", "8": "East", "9": "Army Postal Service" };
const TWO: [string, string][] = [
  ["11", "Delhi"], ["12", "Haryana"], ["13", "Haryana"], ["14", "Punjab"], ["15", "Punjab"], ["16", "Punjab"], ["17", "Himachal Pradesh"], ["18", "Jammu & Kashmir"], ["19", "Jammu & Kashmir"],
  ["20", "Uttar Pradesh"], ["21", "Uttar Pradesh"], ["22", "Uttar Pradesh"], ["23", "Uttar Pradesh"], ["24", "Uttar Pradesh"], ["25", "Uttar Pradesh"], ["26", "Uttar Pradesh"], ["27", "Uttar Pradesh"], ["28", "Uttar Pradesh"],
  ["30", "Rajasthan"], ["31", "Rajasthan"], ["32", "Rajasthan"], ["33", "Rajasthan"], ["34", "Rajasthan"], ["36", "Gujarat"], ["37", "Gujarat"], ["38", "Gujarat"], ["39", "Gujarat"],
  ["40", "Maharashtra"], ["41", "Maharashtra"], ["42", "Maharashtra"], ["43", "Maharashtra"], ["44", "Maharashtra"], ["45", "Madhya Pradesh"], ["46", "Madhya Pradesh"], ["47", "Madhya Pradesh"], ["48", "Madhya Pradesh"], ["49", "Chhattisgarh"],
  ["50", "Telangana"], ["51", "Andhra Pradesh"], ["52", "Andhra Pradesh"], ["53", "Andhra Pradesh"], ["56", "Karnataka"], ["57", "Karnataka"], ["58", "Karnataka"], ["59", "Karnataka"],
  ["60", "Tamil Nadu"], ["61", "Tamil Nadu"], ["62", "Tamil Nadu"], ["63", "Tamil Nadu"], ["64", "Tamil Nadu"], ["65", "Tamil Nadu"], ["66", "Tamil Nadu"], ["67", "Kerala"], ["68", "Kerala"], ["69", "Kerala"],
  ["70", "West Bengal"], ["71", "West Bengal"], ["72", "West Bengal"], ["73", "West Bengal"], ["74", "West Bengal"], ["75", "Odisha"], ["76", "Odisha"], ["77", "Odisha"], ["78", "Assam"], ["79", "North-East"],
  ["80", "Bihar"], ["81", "Bihar / Jharkhand"], ["82", "Bihar / Jharkhand"], ["83", "Jharkhand"], ["84", "Bihar"], ["85", "Bihar"],
];
const THREE: Record<string, string> = {
  "160": "Chandigarh", "194": "Ladakh", "246": "Uttarakhand", "247": "Uttarakhand / Uttar Pradesh", "248": "Uttarakhand", "249": "Uttarakhand", "262": "Uttarakhand / Uttar Pradesh", "263": "Uttarakhand",
  "396": "Gujarat / Dadra & Nagar Haveli and Daman & Diu", "403": "Goa", "605": "Tamil Nadu / Puducherry", "682": "Kerala / Lakshadweep", "737": "Sikkim", "744": "Andaman & Nicobar Islands",
  "790": "Arunachal Pradesh", "791": "Arunachal Pradesh", "792": "Arunachal Pradesh", "793": "Meghalaya", "794": "Meghalaya", "795": "Manipur", "796": "Mizoram", "797": "Nagaland", "798": "Nagaland", "799": "Tripura",
  "813": "Jharkhand", "814": "Jharkhand", "815": "Jharkhand", "816": "Jharkhand", "825": "Jharkhand", "826": "Jharkhand", "827": "Jharkhand", "828": "Jharkhand", "829": "Jharkhand", "831": "Jharkhand", "832": "Jharkhand", "833": "Jharkhand", "834": "Jharkhand", "835": "Jharkhand",
  "800": "Bihar", "801": "Bihar", "802": "Bihar", "803": "Bihar", "804": "Bihar", "805": "Bihar", "811": "Bihar", "812": "Bihar", "821": "Bihar", "823": "Bihar", "824": "Bihar",
};
const TWO_MAP = Object.fromEntries(TWO);
export function pinRegion(pin: string) {
  const zone = ZONES[pin[0]] || "—";
  if (pin[0] === "9") return { zone, state: "Army Postal Service (field post)" };
  return { zone, state: THREE[pin.slice(0, 3)] || TWO_MAP[pin.slice(0, 2)] || "Unassigned / special" };
}
