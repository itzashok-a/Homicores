export interface StateEntry {
  name: string;
  code: string;
  aliases?: string[];
  cities: string[];
}

export const INDIAN_STATES: StateEntry[] = [
  {
    name: 'Maharashtra',
    code: 'MH',
    cities: ['Mumbai', 'Pune', 'Nagpur', 'Thane', 'Palghar', 'Navi Mumbai', 'Nashik', 'Chhatrapati Sambhajinagar', 'Solapur', 'Kolhapur', 'Amravati', 'Vasai-Virar', 'Kalyan-Dombivli', 'Sangli', 'Satara', 'Jalgaon', 'Akola', 'Latur', 'Ahmednagar', 'Panvel'],
  },
  {
    name: 'Delhi',
    code: 'DL',
    aliases: ['New Delhi', 'NCR'],
    cities: ['New Delhi', 'Delhi', 'Dwarka', 'Rohini', 'Pitampura', 'Janakpuri', 'Saket', 'Karol Bagh', 'Lajpat Nagar', 'Vasant Kunj'],
  },
  {
    name: 'Gujarat',
    code: 'GJ',
    cities: ['Ahmedabad', 'Surat', 'Vadodara', 'Rajkot', 'Bhavnagar', 'Jamnagar', 'Gandhinagar', 'Junagadh', 'Anand', 'Vapi', 'Valsad', 'Navsari', 'Bharuch', 'Morbi', 'Mehsana'],
  },
  {
    name: 'Karnataka',
    code: 'KA',
    cities: ['Bengaluru', 'Mysuru', 'Hubballi-Dharwad', 'Mangaluru', 'Belagavi', 'Kalaburagi', 'Davanagere', 'Ballari', 'Shivamogga', 'Tumakuru', 'Udupi'],
  },
  {
    name: 'Tamil Nadu',
    code: 'TN',
    cities: ['Chennai', 'Coimbatore', 'Madurai', 'Tiruchirappalli', 'Salem', 'Tirunelveli', 'Erode', 'Vellore', 'Thoothukudi', 'Tiruppur', 'Thanjavur', 'Hosur'],
  },
  {
    name: 'Uttar Pradesh',
    code: 'UP',
    cities: ['Lucknow', 'Noida', 'Greater Noida', 'Ghaziabad', 'Kanpur', 'Agra', 'Varanasi', 'Prayagraj', 'Meerut', 'Bareilly', 'Aligarh', 'Moradabad', 'Gorakhpur', 'Mathura', 'Jhansi'],
  },
  {
    name: 'Rajasthan',
    code: 'RJ',
    cities: ['Jaipur', 'Jodhpur', 'Udaipur', 'Kota', 'Bikaner', 'Ajmer', 'Bhilwara', 'Alwar', 'Sikar', 'Bhiwadi', 'Sri Ganganagar', 'Pali'],
  },
  {
    name: 'West Bengal',
    code: 'WB',
    cities: ['Kolkata', 'Howrah', 'Siliguri', 'Durgapur', 'Asansol', 'Kharagpur', 'Haldia', 'Bardhaman', 'Malda', 'Darjeeling', 'Kalyani'],
  },
  {
    name: 'Telangana',
    code: 'TS',
    aliases: ['TG'],
    cities: ['Hyderabad', 'Warangal', 'Nizamabad', 'Karimnagar', 'Khammam', 'Secunderabad', 'Mahbubnagar', 'Nalgonda', 'Siddipet'],
  },
  {
    name: 'Andhra Pradesh',
    code: 'AP',
    cities: ['Visakhapatnam', 'Vijayawada', 'Guntur', 'Tirupati', 'Nellore', 'Kurnool', 'Rajahmundry', 'Kakinada', 'Anantapur', 'Kadapa'],
  },
  {
    name: 'Madhya Pradesh',
    code: 'MP',
    cities: ['Indore', 'Bhopal', 'Jabalpur', 'Gwalior', 'Ujjain', 'Sagar', 'Dewas', 'Satna', 'Ratlam', 'Rewa'],
  },
  {
    name: 'Haryana',
    code: 'HR',
    cities: ['Gurugram', 'Faridabad', 'Panipat', 'Ambala', 'Karnal', 'Hisar', 'Rohtak', 'Sonipat', 'Panchkula', 'Yamunanagar', 'Rewari'],
  },
  {
    name: 'Punjab',
    code: 'PB',
    cities: ['Ludhiana', 'Amritsar', 'Jalandhar', 'Patiala', 'Bathinda', 'Mohali', 'Hoshiarpur', 'Pathankot', 'Moga', 'Zirakpur'],
  },
  {
    name: 'Kerala',
    code: 'KL',
    cities: ['Kochi', 'Thiruvananthapuram', 'Kozhikode', 'Thrissur', 'Kollam', 'Kannur', 'Alappuzha', 'Palakkad', 'Kottayam', 'Malappuram'],
  },
  {
    name: 'Bihar',
    code: 'BR',
    cities: ['Patna', 'Gaya', 'Bhagalpur', 'Muzaffarpur', 'Darbhanga', 'Purnia', 'Arrah', 'Begusarai', 'Katihar', 'Samastipur'],
  },
  {
    name: 'Odisha',
    code: 'OD',
    aliases: ['OR', 'Orissa'],
    cities: ['Bhubaneswar', 'Cuttack', 'Rourkela', 'Puri', 'Sambalpur', 'Berhampur', 'Balasore', 'Baripada', 'Jharsuguda'],
  },
  {
    name: 'Jharkhand',
    code: 'JH',
    cities: ['Ranchi', 'Jamshedpur', 'Dhanbad', 'Bokaro Steel City', 'Hazaribagh', 'Deoghar', 'Giridih', 'Phusro', 'Ramgarh'],
  },
  {
    name: 'Assam',
    code: 'AS',
    cities: ['Guwahati', 'Silchar', 'Dibrugarh', 'Jorhat', 'Nagaon', 'Tinsukia', 'Tezpur', 'Bongaigaon'],
  },
  {
    name: 'Chhattisgarh',
    code: 'CG',
    cities: ['Raipur', 'Bhilai', 'Bilaspur', 'Korba', 'Durg', 'Rajnandgaon', 'Raigarh', 'Jagdalpur'],
  },
  {
    name: 'Uttarakhand',
    code: 'UK',
    aliases: ['UA', 'Uttaranchal'],
    cities: ['Dehradun', 'Haridwar', 'Roorkee', 'Haldwani', 'Rishikesh', 'Kashipur', 'Rudrapur', 'Nainital'],
  },
  {
    name: 'Himachal Pradesh',
    code: 'HP',
    cities: ['Shimla', 'Dharamshala', 'Solan', 'Mandi', 'Kullu', 'Baddi', 'Palampur', 'Hamirpur', 'Una'],
  },
  {
    name: 'Goa',
    code: 'GA',
    cities: ['Panaji', 'Margao', 'Vasco da Gama', 'Mapusa', 'Ponda', 'Calangute'],
  },
  {
    name: 'Chandigarh',
    code: 'CH',
    cities: ['Chandigarh', 'Manimajra'],
  },
  {
    name: 'Jammu and Kashmir',
    code: 'JK',
    cities: ['Srinagar', 'Jammu', 'Anantnag', 'Baramulla', 'Udhampur', 'Kathua'],
  },
  {
    name: 'Puducherry',
    code: 'PY',
    aliases: ['Pondicherry'],
    cities: ['Puducherry', 'Karaikal', 'Yanam', 'Mahe'],
  },
  {
    name: 'Tripura',
    code: 'TR',
    cities: ['Agartala', 'Udaipur', 'Dharmanagar'],
  },
  {
    name: 'Meghalaya',
    code: 'ML',
    cities: ['Shillong', 'Tura', 'Jowai'],
  },
  {
    name: 'Manipur',
    code: 'MN',
    cities: ['Imphal', 'Thoubal', 'Churachandpur'],
  },
  {
    name: 'Nagaland',
    code: 'NL',
    cities: ['Kohima', 'Dimapur', 'Mokokchung'],
  },
  {
    name: 'Arunachal Pradesh',
    code: 'AR',
    cities: ['Itanagar', 'Naharlagun', 'Pasighat', 'Tawang'],
  },
  {
    name: 'Mizoram',
    code: 'MZ',
    cities: ['Aizawl', 'Lunglei', 'Champhai'],
  },
  {
    name: 'Sikkim',
    code: 'SK',
    cities: ['Gangtok', 'Namchi', 'Geyzing'],
  },
  {
    name: 'Dadra and Nagar Haveli and Daman and Diu',
    code: 'DN',
    aliases: ['DNHDD', 'Daman and Diu', 'Silvassa'],
    cities: ['Silvassa', 'Daman', 'Diu'],
  },
  {
    name: 'Andaman and Nicobar Islands',
    code: 'AN',
    cities: ['Port Blair', 'Diglipur', 'Car Nicobar'],
  },
  {
    name: 'Ladakh',
    code: 'LA',
    cities: ['Leh', 'Kargil'],
  },
  {
    name: 'Lakshadweep',
    code: 'LD',
    cities: ['Kavaratti', 'Agatti', 'Minicoy'],
  },
];

export const ALL_STATE_NAMES = INDIAN_STATES.map((s) => s.name);

const THREE_DIGIT_PIN_STATE: Record<string, string> = {
  '194': 'Ladakh',
  '244': 'Uttar Pradesh',
  '246': 'Uttarakhand',
  '247': 'Uttar Pradesh',
  '248': 'Uttarakhand',
  '249': 'Uttarakhand',
  '262': 'Uttarakhand',
  '263': 'Uttarakhand',
  '403': 'Goa',
  '605': 'Puducherry',
  '737': 'Sikkim',
  '744': 'Andaman and Nicobar Islands',
  '790': 'Arunachal Pradesh',
  '791': 'Arunachal Pradesh',
  '792': 'Arunachal Pradesh',
  '793': 'Meghalaya',
  '794': 'Meghalaya',
  '795': 'Manipur',
  '796': 'Mizoram',
  '797': 'Nagaland',
  '798': 'Nagaland',
  '799': 'Tripura',
  '814': 'Jharkhand',
  '815': 'Jharkhand',
  '816': 'Jharkhand',
  '822': 'Jharkhand',
  '825': 'Jharkhand',
  '826': 'Jharkhand',
  '827': 'Jharkhand',
  '828': 'Jharkhand',
  '829': 'Jharkhand',
  '831': 'Jharkhand',
  '832': 'Jharkhand',
  '833': 'Jharkhand',
  '834': 'Jharkhand',
  '835': 'Jharkhand',
};

const TWO_DIGIT_PIN_STATE: Record<string, string> = {
  '11': 'Delhi',
  '12': 'Haryana',
  '13': 'Haryana',
  '14': 'Punjab',
  '15': 'Punjab',
  '16': 'Chandigarh',
  '17': 'Himachal Pradesh',
  '18': 'Jammu and Kashmir',
  '19': 'Jammu and Kashmir',
  '20': 'Uttar Pradesh',
  '21': 'Uttar Pradesh',
  '22': 'Uttar Pradesh',
  '23': 'Uttar Pradesh',
  '24': 'Uttar Pradesh',
  '25': 'Uttar Pradesh',
  '26': 'Uttar Pradesh',
  '27': 'Uttar Pradesh',
  '28': 'Uttar Pradesh',
  '30': 'Rajasthan',
  '31': 'Rajasthan',
  '32': 'Rajasthan',
  '33': 'Rajasthan',
  '34': 'Rajasthan',
  '36': 'Gujarat',
  '37': 'Gujarat',
  '38': 'Gujarat',
  '39': 'Gujarat',
  '40': 'Maharashtra',
  '41': 'Maharashtra',
  '42': 'Maharashtra',
  '43': 'Maharashtra',
  '44': 'Maharashtra',
  '45': 'Madhya Pradesh',
  '46': 'Madhya Pradesh',
  '47': 'Madhya Pradesh',
  '48': 'Madhya Pradesh',
  '49': 'Chhattisgarh',
  '50': 'Telangana',
  '51': 'Andhra Pradesh',
  '52': 'Andhra Pradesh',
  '53': 'Andhra Pradesh',
  '56': 'Karnataka',
  '57': 'Karnataka',
  '58': 'Karnataka',
  '59': 'Karnataka',
  '60': 'Tamil Nadu',
  '61': 'Tamil Nadu',
  '62': 'Tamil Nadu',
  '63': 'Tamil Nadu',
  '64': 'Tamil Nadu',
  '67': 'Kerala',
  '68': 'Kerala',
  '69': 'Kerala',
  '70': 'West Bengal',
  '71': 'West Bengal',
  '72': 'West Bengal',
  '73': 'West Bengal',
  '74': 'West Bengal',
  '75': 'Odisha',
  '76': 'Odisha',
  '77': 'Odisha',
  '78': 'Assam',
  '80': 'Bihar',
  '81': 'Bihar',
  '82': 'Bihar',
  '83': 'Bihar',
  '84': 'Bihar',
  '85': 'Bihar',
};

/**
 * Normalize an Indian state/UT name returned by an external API into our canonical list.
 */
export function normalizeIndianState(raw: string): string {
  const cleaned = raw.trim().toLowerCase().replace(/&/g, 'and').replace(/\s+/g, ' ');
  if (!cleaned) return '';
  if (cleaned === 'orissa') return 'Odisha';
  if (cleaned === 'uttaranchal') return 'Uttarakhand';
  if (cleaned === 'pondicherry') return 'Puducherry';
  if (cleaned.includes('dadra') || cleaned.includes('daman')) {
    return 'Dadra and Nagar Haveli and Daman and Diu';
  }
  const exact = INDIAN_STATES.find((s) => s.name.toLowerCase() === cleaned);
  if (exact) return exact.name;
  const partial = INDIAN_STATES.find(
    (s) =>
      s.name.toLowerCase().includes(cleaned) ||
      s.aliases?.some((a) => a.toLowerCase() === cleaned),
  );
  return partial ? partial.name : raw.trim();
}

/**
 * Synchronously infer the likely Indian state from a 2-to-6 digit PIN prefix.
 */
export function inferStateFromPincode(pincode: string): string {
  const digits = pincode.replace(/\D/g, '');
  if (digits.length >= 3) {
    const tri = THREE_DIGIT_PIN_STATE[digits.slice(0, 3)];
    if (tri) return tri;
  }
  if (digits.length >= 2) {
    return TWO_DIGIT_PIN_STATE[digits.slice(0, 2)] || '';
  }
  return '';
}

/**
 * Rank matching state suggestions for autocomplete (starts-with & code aliases first).
 */
export function filterStateSuggestions(query: string, limit = 8): StateEntry[] {
  const q = query.trim().toLowerCase();
  if (!q) return INDIAN_STATES.slice(0, limit);

  const exactOrCode: StateEntry[] = [];
  const startsWith: StateEntry[] = [];
  const contains: StateEntry[] = [];

  for (const s of INDIAN_STATES) {
    const lowerName = s.name.toLowerCase();
    const lowerCode = s.code.toLowerCase();
    const aliasMatch = s.aliases?.some((a) => a.toLowerCase().includes(q));

    if (lowerCode === q || lowerName === q) {
      exactOrCode.push(s);
    } else if (lowerName.startsWith(q)) {
      startsWith.push(s);
    } else if (lowerName.includes(q) || aliasMatch) {
      contains.push(s);
    }
  }

  return [...exactOrCode, ...startsWith, ...contains].slice(0, limit);
}

/**
 * Normalize any pasted, autofilled, or partial Indian phone string into up to 10 digits.
 */
export function extractIndianTenDigits(raw: string): string {
  let cleaned = raw.trim();
  if (/^\+91[\s-]*/.test(cleaned)) {
    cleaned = cleaned.replace(/^\+91[\s-]*/, '');
  } else if (/^91[\s-]+/.test(cleaned)) {
    cleaned = cleaned.replace(/^91[\s-]+/, '');
  }
  const digits = cleaned.replace(/\D/g, '');
  if (!digits) return '';
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  if (digits.length === 11 && digits.startsWith('0')) {
    return digits.slice(1);
  }
  return digits.slice(0, 10);
}

/**
 * Format 10 Indian digits with +91 country prefix for storage and gateway payloads.
 */
export function formatIndianPhone(raw: string): string {
  const ten = extractIndianTenDigits(raw);
  return ten ? `+91 ${ten}` : '';
}

/**
 * Return city suggestions scoped to the selected state (or across major cities if state is blank).
 */
export function filterCitySuggestions(
  cityQuery: string,
  selectedState: string,
  extraLocalities: string[] = [],
  limit = 8,
): string[] {
  const q = cityQuery.trim().toLowerCase();
  const matchedState = INDIAN_STATES.find(
    (s) => s.name.toLowerCase() === selectedState.trim().toLowerCase(),
  );

  const pool = new Set<string>(extraLocalities);
  if (matchedState) {
    for (const c of matchedState.cities) pool.add(c);
  } else {
    for (const s of INDIAN_STATES) {
      for (const c of s.cities.slice(0, 3)) pool.add(c);
    }
  }

  const all = Array.from(pool);
  if (!q) return all.slice(0, limit);

  const starts: string[] = [];
  const contains: string[] = [];
  for (const city of all) {
    const lc = city.toLowerCase();
    if (lc.startsWith(q)) starts.push(city);
    else if (lc.includes(q)) contains.push(city);
  }
  return [...starts, ...contains].slice(0, limit);
}
