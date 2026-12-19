'use strict';

/**
 * All static fixture data for the large-scale seed.
 * Keeping fixtures here makes the seeder modules thin and testable.
 */

// ─── Tenant definitions ────────────────────────────────────────────────────

const TENANT_FIXTURES = [
  {
    key: 'karachi-drives',
    name: 'Karachi Drives',
    slug: 'karachi-drives',
    businessCode: 'KDR001',
    email: 'info@karachidrives.example.com',
    phone: '+92-21-35001234',
    address: 'Plot 47, SITE Area',
    city: 'Karachi',
    country: 'Pakistan',
    description: 'Premium vehicle rental service in the heart of Karachi. Daily, weekly and monthly rentals available.',
    status: 'Active',
    currency: 'PKR',
  },
  {
    key: 'lahore-wheels',
    name: 'Lahore Wheels',
    slug: 'lahore-wheels',
    businessCode: 'LWH002',
    email: 'contact@lahorewheels.example.com',
    phone: '+92-42-37001234',
    address: 'Main Gulberg III',
    city: 'Lahore',
    country: 'Pakistan',
    description: 'Lahore\'s most trusted car rental service. Modern fleet, transparent pricing.',
    status: 'Active',
    currency: 'PKR',
  },
  {
    key: 'islamabad-auto',
    name: 'Islamabad Auto Rentals',
    slug: 'islamabad-auto',
    businessCode: 'IAR003',
    email: 'hello@islamabadauto.example.com',
    phone: '+92-51-28001234',
    address: 'Blue Area, F-6',
    city: 'Islamabad',
    country: 'Pakistan',
    description: 'Capital city car rentals for business and leisure travellers.',
    status: 'Active',
    currency: 'PKR',
  },
  {
    key: 'rawalpindi-rides',
    name: 'Rawalpindi Rides',
    slug: 'rawalpindi-rides',
    businessCode: 'RWR004',
    email: 'ops@rawalpindirides.example.com',
    phone: '+92-51-45001234',
    address: 'Committee Chowk, Saddar',
    city: 'Rawalpindi',
    country: 'Pakistan',
    description: 'Affordable and reliable car rentals across twin cities.',
    status: 'Active',
    currency: 'PKR',
  },
  {
    key: 'faisalabad-fleet',
    name: 'Faisalabad Fleet Services',
    slug: 'faisalabad-fleet',
    businessCode: 'FFS005',
    email: 'fleet@faisalabadfleet.example.com',
    phone: '+92-41-26001234',
    address: 'D-Ground, Madina Town',
    city: 'Faisalabad',
    country: 'Pakistan',
    description: 'Fleet rental solutions for corporate and personal travel in Faisalabad.',
    status: 'Active',
    currency: 'PKR',
  },
  {
    key: 'multan-motors',
    name: 'Multan Motors Rental',
    slug: 'multan-motors',
    businessCode: 'MMR006',
    email: 'book@multanmotors.example.com',
    phone: '+92-61-45001234',
    address: 'Hussain Agahi, Kutchery Road',
    city: 'Multan',
    country: 'Pakistan',
    description: 'Serving the city of saints with quality rental vehicles since 2015.',
    status: 'Active',
    currency: 'PKR',
  },
  {
    key: 'peshawar-cabs',
    name: 'Peshawar Car Rentals',
    slug: 'peshawar-cabs',
    businessCode: 'PCR007',
    email: 'rent@peshawarcabs.example.com',
    phone: '+92-91-28001234',
    address: 'University Road, Hayatabad',
    city: 'Peshawar',
    country: 'Pakistan',
    description: 'KPK\'s premier vehicle rental service with chauffeur options available.',
    status: 'Active',
    currency: 'PKR',
  },
  {
    key: 'hyderabad-hire',
    name: 'Hyderabad Hire Cars',
    slug: 'hyderabad-hire',
    businessCode: 'HHC008',
    email: 'info@hyderabadhire.example.com',
    phone: '+92-22-26001234',
    address: 'Auto Bhan Road, Latifabad',
    city: 'Hyderabad',
    country: 'Pakistan',
    description: 'Sindh\'s affordable car hire for weddings, tours and corporate events.',
    status: 'Pending',
    currency: 'PKR',
  },
  {
    key: 'gujranwala-go',
    name: 'Gujranwala Go Rentals',
    slug: 'gujranwala-go',
    businessCode: 'GGR009',
    email: 'drive@gujranwalago.example.com',
    phone: '+92-55-38001234',
    address: 'G.T. Road, Peoples Colony',
    city: 'Gujranwala',
    country: 'Pakistan',
    description: 'Your travel partner in the industrial city of Gujranwala.',
    status: 'Active',
    currency: 'PKR',
  },
  {
    key: 'sialkot-speedy',
    name: 'Sialkot Speedy Rentals',
    slug: 'sialkot-speedy',
    businessCode: 'SSR010',
    email: 'book@sialkotspeed.example.com',
    phone: '+92-52-32001234',
    address: 'Paris Road, Cantt Area',
    city: 'Sialkot',
    country: 'Pakistan',
    description: 'Fast, reliable and modern vehicle rentals from the city of sports goods.',
    status: 'Suspended',
    currency: 'PKR',
    suspensionReason: 'Pending document verification',
  },
];

// ─── Category templates (5 per tenant, varied) ───────────────────────────

const CATEGORY_TEMPLATES = [
  { name: 'Economy Cars', slug: 'economy-cars', description: 'Budget-friendly small cars for city driving' },
  { name: 'Sedans', slug: 'sedans', description: 'Comfortable mid-size sedans for all occasions' },
  { name: 'SUVs', slug: 'suvs', description: 'Spacious SUVs suitable for family trips and off-road' },
  { name: 'Luxury Cars', slug: 'luxury-cars', description: 'Premium luxury vehicles for executive travel' },
  { name: 'Vans & Minibuses', slug: 'vans-minibuses', description: 'Large capacity vehicles for group travel' },
  { name: 'Hatchbacks', slug: 'hatchbacks', description: 'Compact hatchbacks perfect for urban commuting' },
  { name: 'Pickup Trucks', slug: 'pickup-trucks', description: 'Commercial and recreational pickup trucks' },
  { name: 'Motorcycles', slug: 'motorcycles', description: 'Sports bikes and touring motorcycles' },
  { name: 'Scooters', slug: 'scooters', description: 'City scooters for quick commutes' },
  { name: 'Electric Vehicles', slug: 'electric-vehicles', description: 'Eco-friendly EV rentals' },
];

// ─── Branch area data per city ─────────────────────────────────────────────

const BRANCH_DATA = {
  Karachi: [
    { area: 'DHA Phase V', street: 'Khayaban-e-Ittehad' },
    { area: 'Clifton', street: 'Clifton Block 5' },
    { area: 'Gulshan-e-Iqbal', street: 'Main University Road' },
  ],
  Lahore: [
    { area: 'DHA Phase I', street: 'Walton Road' },
    { area: 'Model Town', street: 'Jail Road' },
    { area: 'Johar Town', street: 'Main Ferozepur Road' },
  ],
  Islamabad: [
    { area: 'F-10 Markaz', street: 'Jinnah Super' },
    { area: 'G-9 Karachi Company', street: 'G-9 Markaz' },
    { area: 'DHA Phase II', street: 'Islamabad Expressway' },
  ],
  Rawalpindi: [
    { area: 'Saddar', street: 'Mall Road' },
    { area: 'Bahria Town', street: 'Phase 7 Main Blvd' },
    { area: 'Westridge', street: 'Murree Road' },
  ],
  Faisalabad: [
    { area: 'People\'s Colony', street: 'Main Sargodha Road' },
    { area: 'Gulberg', street: 'Gulberg Main Road' },
    { area: 'Millat Town', street: 'Millat Road' },
  ],
  Multan: [
    { area: 'Cantt', street: 'Nishtar Road' },
    { area: 'Shah Rukn-e-Alam', street: 'Kutchery Road' },
    { area: 'Model Town', street: 'Model Town Road' },
  ],
  Peshawar: [
    { area: 'Hayatabad', street: 'Main Phase 4' },
    { area: 'Cantt', street: 'Saddar Road' },
    { area: 'Gulbahar', street: 'Charsadda Road' },
  ],
  Hyderabad: [
    { area: 'Latifabad', street: 'Unit 9' },
    { area: 'Qasimabad', street: 'Main Qasimabad Road' },
    { area: 'Cantt', street: 'Thandi Sarak' },
  ],
  Gujranwala: [
    { area: 'Sialkot Road', street: 'Ravi Road' },
    { area: 'Gulberg', street: 'District Courts Road' },
    { area: 'Cantt', street: 'Cantt Road' },
  ],
  Sialkot: [
    { area: 'Paris Road', street: 'Cantt Area' },
    { area: 'Shahabpura', street: 'Main Daska Road' },
    { area: 'Allama Iqbal Town', street: 'Circular Road' },
  ],
};

// ─── Vehicle specs by category ─────────────────────────────────────────────

const VEHICLE_SPECS = {
  'economy-cars': [
    { name: 'Suzuki Alto VX', brand: 'Suzuki', model: 'Alto', year: 2022, fuelType: 'Petrol', transmission: 'Manual', seatingCapacity: 5, dailyPriceMin: 2500, dailyPriceMax: 3500 },
    { name: 'Suzuki Alto VXR', brand: 'Suzuki', model: 'Alto VXR', year: 2023, fuelType: 'Petrol', transmission: 'Automatic', seatingCapacity: 5, dailyPriceMin: 3000, dailyPriceMax: 4000 },
    { name: 'Daihatsu Mira', brand: 'Daihatsu', model: 'Mira', year: 2021, fuelType: 'Petrol', transmission: 'Automatic', seatingCapacity: 4, dailyPriceMin: 2800, dailyPriceMax: 3800 },
    { name: 'Suzuki Cultus VXL', brand: 'Suzuki', model: 'Cultus', year: 2022, fuelType: 'Petrol', transmission: 'Manual', seatingCapacity: 5, dailyPriceMin: 3200, dailyPriceMax: 4200 },
  ],
  'sedans': [
    { name: 'Toyota Corolla GLi', brand: 'Toyota', model: 'Corolla', year: 2022, fuelType: 'Petrol', transmission: 'Manual', seatingCapacity: 5, dailyPriceMin: 5000, dailyPriceMax: 7000 },
    { name: 'Toyota Corolla Altis', brand: 'Toyota', model: 'Corolla Altis', year: 2023, fuelType: 'Petrol', transmission: 'Automatic', seatingCapacity: 5, dailyPriceMin: 6000, dailyPriceMax: 8500 },
    { name: 'Honda Civic Oriel', brand: 'Honda', model: 'Civic', year: 2022, fuelType: 'Petrol', transmission: 'Automatic', seatingCapacity: 5, dailyPriceMin: 7000, dailyPriceMax: 9500 },
    { name: 'Honda City Aspire', brand: 'Honda', model: 'City', year: 2023, fuelType: 'Petrol', transmission: 'Automatic', seatingCapacity: 5, dailyPriceMin: 5500, dailyPriceMax: 7500 },
    { name: 'Toyota Yaris ATIV', brand: 'Toyota', model: 'Yaris', year: 2022, fuelType: 'Petrol', transmission: 'Automatic', seatingCapacity: 5, dailyPriceMin: 4500, dailyPriceMax: 6500 },
  ],
  'suvs': [
    { name: 'Toyota Fortuner V', brand: 'Toyota', model: 'Fortuner', year: 2022, fuelType: 'Diesel', transmission: 'Automatic', seatingCapacity: 7, dailyPriceMin: 15000, dailyPriceMax: 22000 },
    { name: 'Honda BR-V S', brand: 'Honda', model: 'BR-V', year: 2022, fuelType: 'Petrol', transmission: 'Automatic', seatingCapacity: 7, dailyPriceMin: 9000, dailyPriceMax: 13000 },
    { name: 'Hyundai Tucson GLS', brand: 'Hyundai', model: 'Tucson', year: 2023, fuelType: 'Petrol', transmission: 'Automatic', seatingCapacity: 5, dailyPriceMin: 12000, dailyPriceMax: 18000 },
    { name: 'Kia Sportage Alpha', brand: 'Kia', model: 'Sportage', year: 2023, fuelType: 'Petrol', transmission: 'Automatic', seatingCapacity: 5, dailyPriceMin: 11000, dailyPriceMax: 16000 },
    { name: 'Toyota Land Cruiser', brand: 'Toyota', model: 'Land Cruiser', year: 2021, fuelType: 'Diesel', transmission: 'Automatic', seatingCapacity: 8, dailyPriceMin: 25000, dailyPriceMax: 35000 },
  ],
  'luxury-cars': [
    { name: 'Toyota Camry Grande', brand: 'Toyota', model: 'Camry', year: 2022, fuelType: 'Hybrid', transmission: 'Automatic', seatingCapacity: 5, dailyPriceMin: 18000, dailyPriceMax: 28000 },
    { name: 'Honda Accord', brand: 'Honda', model: 'Accord', year: 2021, fuelType: 'Petrol', transmission: 'Automatic', seatingCapacity: 5, dailyPriceMin: 15000, dailyPriceMax: 22000 },
    { name: 'BMW 3 Series', brand: 'BMW', model: '3 Series', year: 2022, fuelType: 'Petrol', transmission: 'Automatic', seatingCapacity: 5, dailyPriceMin: 25000, dailyPriceMax: 40000 },
    { name: 'Mercedes C-Class', brand: 'Mercedes-Benz', model: 'C-Class', year: 2021, fuelType: 'Petrol', transmission: 'Automatic', seatingCapacity: 5, dailyPriceMin: 28000, dailyPriceMax: 45000 },
  ],
  'vans-minibuses': [
    { name: 'Toyota HiAce Grand Cabin', brand: 'Toyota', model: 'HiAce', year: 2022, fuelType: 'Diesel', transmission: 'Manual', seatingCapacity: 15, dailyPriceMin: 10000, dailyPriceMax: 15000 },
    { name: 'Suzuki APV', brand: 'Suzuki', model: 'APV', year: 2021, fuelType: 'Petrol', transmission: 'Manual', seatingCapacity: 8, dailyPriceMin: 6000, dailyPriceMax: 9000 },
    { name: 'Toyota Land Cruiser Prado', brand: 'Toyota', model: 'Prado', year: 2022, fuelType: 'Diesel', transmission: 'Automatic', seatingCapacity: 8, dailyPriceMin: 20000, dailyPriceMax: 30000 },
  ],
  'hatchbacks': [
    { name: 'Suzuki Swift GL', brand: 'Suzuki', model: 'Swift', year: 2022, fuelType: 'Petrol', transmission: 'Automatic', seatingCapacity: 5, dailyPriceMin: 4000, dailyPriceMax: 6000 },
    { name: 'Toyota Vitz', brand: 'Toyota', model: 'Vitz', year: 2021, fuelType: 'Petrol', transmission: 'Automatic', seatingCapacity: 5, dailyPriceMin: 4500, dailyPriceMax: 6500 },
    { name: 'Honda Fit', brand: 'Honda', model: 'Fit', year: 2020, fuelType: 'Petrol', transmission: 'Automatic', seatingCapacity: 5, dailyPriceMin: 4200, dailyPriceMax: 6200 },
    { name: 'Daihatsu Move', brand: 'Daihatsu', model: 'Move', year: 2021, fuelType: 'Petrol', transmission: 'Automatic', seatingCapacity: 4, dailyPriceMin: 3500, dailyPriceMax: 5000 },
  ],
  'pickup-trucks': [
    { name: 'Toyota Hilux Revo G', brand: 'Toyota', model: 'Hilux', year: 2022, fuelType: 'Diesel', transmission: 'Manual', seatingCapacity: 5, dailyPriceMin: 12000, dailyPriceMax: 18000 },
    { name: 'Isuzu D-Max LS', brand: 'Isuzu', model: 'D-Max', year: 2021, fuelType: 'Diesel', transmission: 'Automatic', seatingCapacity: 5, dailyPriceMin: 10000, dailyPriceMax: 15000 },
  ],
  'motorcycles': [
    { name: 'Honda CB150F', brand: 'Honda', model: 'CB150F', year: 2022, fuelType: 'Petrol', transmission: 'Manual', seatingCapacity: 2, dailyPriceMin: 1200, dailyPriceMax: 1800 },
    { name: 'Yamaha YBR 125G', brand: 'Yamaha', model: 'YBR 125G', year: 2022, fuelType: 'Petrol', transmission: 'Manual', seatingCapacity: 2, dailyPriceMin: 1000, dailyPriceMax: 1500 },
    { name: 'Honda CG 125', brand: 'Honda', model: 'CG 125', year: 2023, fuelType: 'Petrol', transmission: 'Manual', seatingCapacity: 2, dailyPriceMin: 800, dailyPriceMax: 1200 },
  ],
  'scooters': [
    { name: 'Honda Activa 125', brand: 'Honda', model: 'Activa 125', year: 2022, fuelType: 'Petrol', transmission: 'Automatic', seatingCapacity: 2, dailyPriceMin: 900, dailyPriceMax: 1400 },
    { name: 'United Scooter 100cc', brand: 'United', model: 'US-100', year: 2021, fuelType: 'Petrol', transmission: 'Automatic', seatingCapacity: 2, dailyPriceMin: 700, dailyPriceMax: 1100 },
  ],
  'electric-vehicles': [
    { name: 'Audi e-tron', brand: 'Audi', model: 'e-tron', year: 2022, fuelType: 'Electric', transmission: 'Automatic', seatingCapacity: 5, dailyPriceMin: 20000, dailyPriceMax: 32000 },
    { name: 'BYD Han EV', brand: 'BYD', model: 'Han EV', year: 2023, fuelType: 'Electric', transmission: 'Automatic', seatingCapacity: 5, dailyPriceMin: 15000, dailyPriceMax: 25000 },
  ],
};

// ─── Pakistani first & last names ─────────────────────────────────────────

const FIRST_NAMES = [
  'Ahmed', 'Ali', 'Usman', 'Hassan', 'Muhammad', 'Omar', 'Bilal', 'Zain', 'Farhan', 'Imran',
  'Asad', 'Kamran', 'Tariq', 'Nasir', 'Sajid', 'Waqar', 'Faisal', 'Adeel', 'Babar', 'Danish',
  'Ayesha', 'Fatima', 'Zara', 'Sara', 'Hira', 'Mariam', 'Sana', 'Nadia', 'Rabia', 'Amna',
  'Sumera', 'Faiza', 'Rida', 'Iqra', 'Mahnoor', 'Rimsha', 'Sidra', 'Aisha', 'Maryam', 'Layla',
  'Hamza', 'Shahzaib', 'Raza', 'Jawad', 'Zubair', 'Aamir', 'Shoaib', 'Irfan', 'Tahir', 'Nabeel',
  'Qasim', 'Waleed', 'Saad', 'Atif', 'Shehzad', 'Rizwan', 'Talha', 'Ahsan', 'Rehan', 'Junaid',
];

const LAST_NAMES = [
  'Khan', 'Malik', 'Chaudhry', 'Sheikh', 'Siddiqui', 'Baig', 'Qureshi', 'Ansari', 'Mirza', 'Rao',
  'Butt', 'Ahmed', 'Hashmi', 'Abbasi', 'Hussain', 'Raza', 'Ali', 'Shah', 'Akhtar', 'Javed',
  'Nawaz', 'Pasha', 'Bhatti', 'Gillani', 'Warraich', 'Cheema', 'Gondal', 'Ranjha', 'Sandhu', 'Virk',
  'Memon', 'Bhutto', 'Zardari', 'Leghari', 'Talpur', 'Channa', 'Siyal', 'Brohi', 'Lashari', 'Khoso',
];

// ─── Review comment templates ─────────────────────────────────────────────

const REVIEW_COMMENTS_POSITIVE = [
  'Excellent condition vehicle, very smooth drive. Would definitely rent again.',
  'Great experience, the car was clean and well-maintained.',
  'Very punctual service. The vehicle was exactly as described.',
  'Comfortable ride, fuel efficient and very affordable. Highly recommended.',
  'Professional staff, quick handover process. The car performed brilliantly.',
  'Five-star service from booking to return. The SUV was perfect for our family trip.',
  'Outstanding rental experience. The vehicle was spotless and drove like new.',
  'Superb condition. AC was working perfectly and the car was freshly serviced.',
  'Very happy with the rental. No hidden charges, very transparent pricing.',
  'The booking process was seamless and the vehicle was ready on time.',
  'Amazing experience, the motorcycle was well-tuned and very fuel-efficient.',
  'Impressive fleet quality. Will definitely use this service again for my next trip.',
];

const REVIEW_COMMENTS_NEUTRAL = [
  'Decent vehicle, served the purpose. Nothing extraordinary.',
  'Good service overall. Minor scratches were already noted in the report.',
  'Vehicle was okay, could have been cleaner. Service was polite though.',
  'Average experience. Delivery was slightly delayed but staff was helpful.',
  'Car was fine for city driving. Expected slightly better fuel economy.',
  'Satisfactory rental. The process could be faster at pickup.',
];

const REVIEW_COMMENTS_NEGATIVE = [
  'Vehicle had some issues with the AC. Otherwise it was acceptable.',
  'The handover process took longer than expected. Vehicle condition was okay.',
  'Slightly disappointed with the cleanliness but the drive was smooth.',
  'Car was fine but I expected a newer model for the quoted price.',
];

// ─── Booking notes templates ───────────────────────────────────────────────

const BOOKING_NOTES = [
  'Please ensure vehicle is fully fueled before handover.',
  'Need the vehicle early morning, please coordinate timing.',
  'Wedding event rental, please ensure clean and presentable.',
  'Corporate trip to Lahore, need vehicle in excellent condition.',
  'Family trip, child seat would be appreciated if available.',
  'Airport pickup required, please confirm availability.',
  'Long distance drive, ensure tyres are in good condition.',
  '',
  '',
  '',
  '',
];

// ─── Cancellation reasons ─────────────────────────────────────────────────

const CANCELLATION_REASONS = [
  'Change in travel plans',
  'Found alternative transport',
  'Emergency came up',
  'Price was higher than expected',
  'Vehicle model not suitable',
];

// ─── Rejection reasons ────────────────────────────────────────────────────

const REJECTION_REASONS = [
  'Vehicle not available on requested dates',
  'Customer verification incomplete',
  'Requested dates overlap with existing booking',
  'Vehicle under maintenance on requested dates',
];

module.exports = {
  TENANT_FIXTURES,
  CATEGORY_TEMPLATES,
  BRANCH_DATA,
  VEHICLE_SPECS,
  FIRST_NAMES,
  LAST_NAMES,
  REVIEW_COMMENTS_POSITIVE,
  REVIEW_COMMENTS_NEUTRAL,
  REVIEW_COMMENTS_NEGATIVE,
  BOOKING_NOTES,
  CANCELLATION_REASONS,
  REJECTION_REASONS,
};
