// KinnFit 4.0 P5: a static India-wide list of areas (F9-03). Used to look for Clubs without GPS and as the public area name of a Club.
// [name, city, lat, lng]. The coordinates are the middle of the area, rounded to 0.01 degrees (about 1 km), so even this list cannot point at a home.
export const AREAS = [
  ['Koramangala', 'Bengaluru', 12.94, 77.62], ['Indiranagar', 'Bengaluru', 12.98, 77.64], ['HSR Layout', 'Bengaluru', 12.91, 77.64], ['Cubbon Park', 'Bengaluru', 12.98, 77.59],
  ['Whitefield', 'Bengaluru', 12.97, 77.75], ['Jayanagar', 'Bengaluru', 12.93, 77.59], ['Malleshwaram', 'Bengaluru', 13.0, 77.56], ['Hebbal', 'Bengaluru', 13.04, 77.6],
  ['Electronic City', 'Bengaluru', 12.85, 77.66], ['Bellandur', 'Bengaluru', 12.93, 77.68], ['JP Nagar', 'Bengaluru', 12.91, 77.59], ['Marathahalli', 'Bengaluru', 12.96, 77.7],
  ['Bandra', 'Mumbai', 19.06, 72.83], ['Andheri', 'Mumbai', 19.12, 72.85], ['Powai', 'Mumbai', 19.12, 72.91], ['Juhu', 'Mumbai', 19.1, 72.83], ['Colaba', 'Mumbai', 18.91, 72.81],
  ['Thane', 'Mumbai region', 19.2, 72.97], ['Navi Mumbai', 'Mumbai region', 19.03, 73.03], ['Lodhi Garden', 'Delhi', 28.59, 77.22], ['Connaught Place', 'Delhi', 28.63, 77.22],
  ['Saket', 'Delhi', 28.52, 77.21], ['Dwarka', 'Delhi', 28.59, 77.05], ['Noida', 'Delhi NCR', 28.57, 77.32], ['Gurugram', 'Delhi NCR', 28.46, 77.03],
  ['Banjara Hills', 'Hyderabad', 17.41, 78.44], ['Gachibowli', 'Hyderabad', 17.44, 78.35], ['Hitech City', 'Hyderabad', 17.45, 78.38], ['Secunderabad', 'Hyderabad', 17.44, 78.5],
  ['T Nagar', 'Chennai', 13.04, 80.23], ['Adyar', 'Chennai', 13.0, 80.26], ['Besant Nagar', 'Chennai', 13.0, 80.27], ['Anna Nagar', 'Chennai', 13.09, 80.21], ['OMR', 'Chennai', 12.9, 80.23],
  ['Salt Lake', 'Kolkata', 22.58, 88.42], ['Park Street', 'Kolkata', 22.55, 88.35], ['New Town', 'Kolkata', 22.58, 88.47], ['Koregaon Park', 'Pune', 18.54, 73.89],
  ['Kothrud', 'Pune', 18.5, 73.81], ['Hinjewadi', 'Pune', 18.59, 73.74], ['Viman Nagar', 'Pune', 18.57, 73.91], ['Satellite', 'Ahmedabad', 23.03, 72.52],
  ['Navrangpura', 'Ahmedabad', 23.04, 72.56], ['Riverfront', 'Ahmedabad', 23.03, 72.57], ['Adajan', 'Surat', 21.2, 72.79], ['Vesu', 'Surat', 21.14, 72.77],
  ['C Scheme', 'Jaipur', 26.91, 75.8], ['Vaishali Nagar', 'Jaipur', 26.91, 75.74], ['Gomti Nagar', 'Lucknow', 26.85, 81.0], ['Hazratganj', 'Lucknow', 26.85, 80.94],
  ['Sector 17', 'Chandigarh', 30.74, 76.78], ['Panchkula', 'Chandigarh region', 30.69, 76.86], ['Kakkanad', 'Kochi', 10.0, 76.35], ['Marine Drive', 'Kochi', 9.98, 76.28],
  ['Kowdiar', 'Thiruvananthapuram', 8.52, 76.95], ['RS Puram', 'Coimbatore', 11.0, 76.95], ['Anna Salai', 'Madurai', 9.92, 78.12], ['Vijay Nagar', 'Indore', 22.75, 75.89],
  ['Arera Colony', 'Bhopal', 23.21, 77.43], ['Dharampeth', 'Nagpur', 21.14, 79.07], ['Siripuram', 'Visakhapatnam', 17.72, 83.31], ['Patrapada', 'Bhubaneswar', 20.27, 85.82],
  ['Boring Road', 'Patna', 25.61, 85.13], ['Ranchi Lake', 'Ranchi', 23.37, 85.32], ['GS Road', 'Guwahati', 26.15, 91.77], ['Rajpur Road', 'Dehradun', 30.34, 78.06],
  ['Panaji', 'Goa', 15.5, 73.83], ['Candolim', 'Goa', 15.52, 73.76], ['Mysore Palace', 'Mysuru', 12.3, 76.65], ['Srinagar Dal Lake', 'Srinagar', 34.09, 74.83]
];
const T = x => x * Math.PI / 180;
const dist = (a, b, c, d) => { const R = 6371, dl = T(c - a), dn = T(d - b), h = Math.sin(dl / 2) ** 2 + Math.cos(T(a)) * Math.cos(T(c)) * Math.sin(dn / 2) ** 2; return 2 * R * Math.asin(Math.sqrt(h)); };
// The nearest listed area to a point, with how far it is (km).
export function nearestArea(lat, lng) {
  let best = null, bd = 1e9;
  AREAS.forEach(a => { const d = dist(lat, lng, a[2], a[3]); if (d < bd) { bd = d; best = a; } });
  return best ? { area: best, km: bd } : null;
}
export const areaLabel = a => 'Near ' + a[0] + ', ' + a[1];
export function searchAreas(q) {
  q = String(q || '').trim().toLowerCase(); if (!q) return AREAS.slice(0, 12);
  return AREAS.filter(a => (a[0] + ' ' + a[1]).toLowerCase().includes(q)).slice(0, 12);
}
