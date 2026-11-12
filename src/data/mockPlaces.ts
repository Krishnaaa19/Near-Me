import { Place } from '../types';

export const INITIAL_MOCK_PLACES: Omit<Place, 'distanceKm'>[] = [
  // ================= HYDERABAD =================
  // Temples
  {
    id: 'hyd-temple-1',
    name: 'Birla Mandir',
    category: 'temple',
    rating: 4.7,
    userRatingsTotal: 48920,
    address: 'Hill Fort Rd, Ambedkar Colony, Khairtabad, Hyderabad, Telangana 500004',
    location: { lat: 17.4062, lng: 78.4691 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1590076212472-a636368d408c?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Khairtabad, Hyderabad',
    phoneNumber: '+91 40 2345 0158',
    website: 'https://telanganatourism.gov.in',
    openingHours: ['Monday - Sunday: 7:00 AM – 12:00 PM, 3:00 PM – 9:00 PM'],
    amenities: ['Darshan Queue', 'Shoe Stand', 'Hilltop View', 'Prasadam Counter', 'Photography Prohibited'],
    reviews: [
      {
        author: 'Ananya Sharma',
        rating: 5,
        text: 'Majestic white marble temple perched atop a 280-foot high hill. Spectacular panoramic sunset view of Hussain Sagar Lake and Hyderabad city.',
        time: '2 days ago',
      },
      {
        author: 'Karthik Reddy',
        rating: 5,
        text: 'Very peaceful atmosphere with spiritual chanting. Free entry and well organized.',
        time: '1 week ago',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=Birla+Mandir+Hyderabad',
  },
  {
    id: 'hyd-temple-2',
    name: 'Chilkur Balaji Temple (Visa Balaji)',
    category: 'temple',
    rating: 4.8,
    userRatingsTotal: 34150,
    address: 'Chilkur Village, Gandipet, Hyderabad, Telangana 500075',
    location: { lat: 17.3601, lng: 78.2995 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1609766857041-ed402ea8069a?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1544816155-12df9643f363?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Gandipet, Hyderabad',
    phoneNumber: '+91 8417 235555',
    openingHours: ['Monday - Sunday: 6:00 AM – 8:00 PM'],
    amenities: ['Pradakshina Pathway', 'No Hundi/Donations Policy', 'Shoe Stand', 'Coconuts Available'],
    reviews: [
      {
        author: 'Suresh Varma',
        rating: 5,
        text: 'Famous temple where devotees perform 11 circumambulations for a wish and 108 upon fulfillment. No VIP passes or money accepted, pure equality.',
        time: '3 days ago',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=Chilkur+Balaji+Temple+Hyderabad',
  },
  {
    id: 'hyd-temple-3',
    name: 'Jagannath Temple Banjara Hills',
    category: 'temple',
    rating: 4.7,
    userRatingsTotal: 18400,
    address: 'Plot No. 1269, Road No. 12, Banjara Hills, Hyderabad, Telangana 500034',
    location: { lat: 17.4194, lng: 78.4385 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1567157577867-05ccb1388e66?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Banjara Hills, Hyderabad',
    openingHours: ['Monday - Sunday: 6:00 AM – 1:00 PM, 4:00 PM – 9:00 PM'],
    amenities: ['Odia Architecture', 'Spacious Courtyard', 'Prasadam Stall', 'Wheelchair Accessible'],
    reviews: [
      {
        author: 'Priyanka Das',
        rating: 5,
        text: 'Exact replica of the Puri Jagannath temple with intricate red sandstone carvings. Very serene.',
        time: '4 days ago',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=Jagannath+Temple+Banjara+Hills',
  },

  // Restaurants
  {
    id: 'hyd-restaurant-1',
    name: 'Paradise Biryani - Secunderabad Flagship',
    category: 'restaurant',
    rating: 4.4,
    userRatingsTotal: 62450,
    priceLevel: 2,
    address: 'Paradise Circle, SD Road, Secunderabad, Telangana 500003',
    location: { lat: 17.4416, lng: 78.4872 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1563379091339-03b21ab4a4f8?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1589302168068-964664d93dc0?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Secunderabad',
    phoneNumber: '+91 40 6666 5555',
    website: 'https://paradisefoodcourt.in',
    cuisineType: 'Hyderabadi & Mughlai',
    isVegetarian: false,
    openingHours: ['Monday - Sunday: 11:30 AM – 11:30 PM'],
    amenities: ['Family Dining', 'AC Hall', 'Valet Parking', 'Takeaway Counter', 'Mirchi Ka Salan'],
    reviews: [
      {
        author: 'Rahul Sen',
        rating: 5,
        text: 'Legendary Hyderabadi mutton dum biryani with tender fragrant rice and perfect spice level. Must try Double Ka Meetha!',
        time: 'Yesterday',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=Paradise+Biryani+Secunderabad',
  },
  {
    id: 'hyd-restaurant-2',
    name: 'Chutneys - Banjara Hills',
    category: 'restaurant',
    rating: 4.5,
    userRatingsTotal: 29800,
    priceLevel: 2,
    address: 'Road No. 1, Opposite Vengal Rao Park, Banjara Hills, Hyderabad, Telangana 500034',
    location: { lat: 17.4208, lng: 78.4485 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1610192244261-3f33de3f55e4?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Banjara Hills',
    phoneNumber: '+91 40 2335 8484',
    cuisineType: 'South Indian Pure Vegetarian',
    isVegetarian: true,
    openingHours: ['Monday - Sunday: 7:00 AM – 11:00 PM'],
    amenities: ['Pure Veg', '6 Signature Chutneys', 'Steamed Dosa', 'Filter Coffee', 'Family Friendly'],
    reviews: [
      {
        author: 'Deepa Krishnan',
        rating: 5,
        text: 'World-famous Guntur Idli and Babai Hotel Dosa served with 6 distinctive fresh chutneys. Allapuzha ginger chutney is out of this world.',
        time: '3 days ago',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=Chutneys+Banjara+Hills+Hyderabad',
  },
  {
    id: 'hyd-restaurant-3',
    name: 'Bawarchi Restaurant - RTC X Roads',
    category: 'restaurant',
    rating: 4.3,
    userRatingsTotal: 71200,
    priceLevel: 2,
    address: 'RTC X Roads, Opposite Sandhya Theatre, Chikkadpally, Hyderabad, Telangana 500020',
    location: { lat: 17.4042, lng: 78.4983 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1546833999-b9f581a1996d?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Chikkadpally, Hyderabad',
    cuisineType: 'Authentic Hyderabadi',
    isVegetarian: false,
    openingHours: ['Monday - Sunday: 11:00 AM – 11:45 PM'],
    amenities: ['AC Sections', 'Bheemili Fish Fry', 'Special Mutton Biryani', 'Fast Service'],
    reviews: [
      {
        author: 'Vikram Rao',
        rating: 5,
        text: 'The original Bawarchi at RTC X Roads! The mutton biryani here is packed with spicy masala and flavor. Unmatched aroma.',
        time: '5 days ago',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=Bawarchi+RTC+X+Roads+Hyderabad',
  },

  // Hotels
  {
    id: 'hyd-hotel-1',
    name: 'Taj Falaknuma Palace',
    category: 'hotel',
    rating: 4.9,
    userRatingsTotal: 14200,
    priceLevel: 4,
    address: 'Engine Bowli, Fatima Nagar, Falaknuma, Hyderabad, Telangana 500053',
    location: { lat: 17.3314, lng: 78.4678 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Falaknuma, Hyderabad',
    phoneNumber: '+91 40 6629 8585',
    website: 'https://tajhotels.com',
    openingHours: ['24/7 Front Desk & Concierge'],
    amenities: ['Horse Carriage Arrival', 'Heritage Walk', 'Fine Dining 101 Table', 'Luxury Spa', 'Swimming Pool', 'Butler Service'],
    reviews: [
      {
        author: 'Alistair Wright',
        rating: 5,
        text: 'A royal palace turned luxury hotel. The arrival by horse carriage with rose petal shower is unforgettable. Nizam history everywhere.',
        time: '1 week ago',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=Taj+Falaknuma+Palace+Hyderabad',
  },
  {
    id: 'hyd-hotel-2',
    name: 'ITC Kohenur, a Luxury Collection Hotel',
    category: 'hotel',
    rating: 4.8,
    userRatingsTotal: 12500,
    priceLevel: 4,
    address: 'Plot No. 5, HITEC City, Madhapur, Hyderabad, Telangana 500081',
    location: { lat: 17.4385, lng: 78.3812 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1571896349842-33c89424de2d?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'HITEC City, Madhapur',
    phoneNumber: '+91 40 6766 0101',
    website: 'https://marriott.com',
    openingHours: ['24/7 Reception & Room Service'],
    amenities: ['Lake View Rooms', 'Infinity Pool', 'Dum Pukht Restaurant', 'Kaya Kalp Spa', 'High-Speed Wi-Fi', 'Executive Lounge'],
    reviews: [
      {
        author: 'Sanjay Kapoor',
        rating: 5,
        text: 'Exceptional contemporary luxury in the heart of HITEC City. Overlooking Durgam Cheruvu lake. World-class culinary experiences.',
        time: '3 days ago',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=ITC+Kohenur+HITEC+City+Hyderabad',
  },
  {
    id: 'hyd-hotel-3',
    name: 'The Park Hyderabad',
    category: 'hotel',
    rating: 4.5,
    userRatingsTotal: 11800,
    priceLevel: 3,
    address: '22 Raj Bhavan Rd, Somajiguda, Hyderabad, Telangana 500082',
    location: { lat: 17.4241, lng: 78.4632 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Somajiguda, Hyderabad',
    phoneNumber: '+91 40 2345 6789',
    website: 'https://theparkhotels.com',
    openingHours: ['24/7 Check-in'],
    amenities: ['Lakefront View', 'Infinity Pool', 'Nightclub', 'Rooftop Bar', 'Business Center'],
    reviews: [
      {
        author: 'Neha Roy',
        rating: 4,
        text: 'Chic design inspired by jewelry and gemstones. Great view of Hussain Sagar and centrally located.',
        time: '2 weeks ago',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=The+Park+Hyderabad',
  },

  // Cafes
  {
    id: 'hyd-cafe-1',
    name: 'Roastery Coffee House - Banjara Hills',
    category: 'cafe',
    rating: 4.7,
    userRatingsTotal: 19600,
    priceLevel: 2,
    address: 'House 418, 8-2-287/12, Road No. 14, Banjara Hills, Hyderabad, Telangana 500034',
    location: { lat: 17.4168, lng: 78.4359 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Banjara Hills',
    phoneNumber: '+91 40 2355 4567',
    openingHours: ['Monday - Sunday: 8:00 AM – 11:00 PM'],
    amenities: ['Specialty Brews', 'Outdoor Garden Seating', 'Pet Friendly', 'Free Wi-Fi', 'Pour-over & Cold Brews'],
    reviews: [
      {
        author: 'Arjun Nambiar',
        rating: 5,
        text: 'The best specialty coffee place in Hyderabad! Beautiful lush courtyard ambiance. The Cranberry Cold Brew and sourdough toast are incredible.',
        time: 'Yesterday',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=Roastery+Coffee+House+Hyderabad',
  },
  {
    id: 'hyd-cafe-2',
    name: 'Conçù - Jubilee Hills',
    category: 'cafe',
    rating: 4.6,
    userRatingsTotal: 15400,
    priceLevel: 3,
    address: 'Plot No. 479/B, Road No. 21, Jubilee Hills, Hyderabad, Telangana 500033',
    location: { lat: 17.4328, lng: 78.4071 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80',
      'https://images.unsplash.com/photo-1509440159596-0249088772ff?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Jubilee Hills',
    phoneNumber: '+91 99858 00041',
    website: 'https://concu.in',
    openingHours: ['Monday - Sunday: 10:00 AM – 11:00 PM'],
    amenities: ['Artisanal Patisserie', 'European Pastries', 'Specialty Latte', 'Indoor AC & Garden'],
    reviews: [
      {
        author: 'Sunita Menon',
        rating: 5,
        text: 'Exquisite French pastries, macarons, and decadent chocolate entremets. The tiramisu and hazelnut tart are sublime.',
        time: '3 days ago',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=Concu+Jubilee+Hills+Hyderabad',
  },
  {
    id: 'hyd-cafe-3',
    name: 'Nimrah Cafe and Bakery - Charminar',
    category: 'cafe',
    rating: 4.6,
    userRatingsTotal: 38200,
    priceLevel: 1,
    address: '20-4-1238/39, Beside Mecca Masjid, Charminar Rd, Hyderabad, Telangana 500002',
    location: { lat: 17.3616, lng: 78.4747 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Charminar, Old City',
    phoneNumber: '+91 98487 34229',
    openingHours: ['Monday - Sunday: 4:00 AM – 11:30 PM'],
    amenities: ['Historic Charminar View', 'Irani Chai', 'Osmania Biscuits', 'Tie Biscuit', 'Outdoor Standing Tables'],
    reviews: [
      {
        author: 'Zameer Khan',
        rating: 5,
        text: 'Iconic spot right opposite Charminar. Piping hot Irani chai paired with crumbly salty-sweet Osmania biscuits while hearing the morning bells.',
        time: '4 days ago',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=Nimrah+Cafe+and+Bakery+Charminar',
  },

  // ================= BENGALURU =================
  {
    id: 'blr-temple-1',
    name: 'ISKCON Temple Bangalore',
    category: 'temple',
    rating: 4.8,
    userRatingsTotal: 78200,
    address: 'Hare Krishna Hill, Chord Rd, Rajajinagar, Bengaluru, Karnataka 560010',
    location: { lat: 13.0098, lng: 77.5511 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Rajajinagar, Bengaluru',
    openingHours: ['Monday - Sunday: 4:15 AM – 5:00 AM, 7:15 AM – 1:00 PM, 4:15 PM – 8:30 PM'],
    amenities: ['Kirtan Hall', 'Huge Prasadam Food Court', 'Gold Plated Dhwaja Stambha', 'Elevators Available'],
    reviews: [
      {
        author: 'Vinay Kumar',
        rating: 5,
        text: 'One of the largest ISKCON temples globally. Impeccable cleanliness and mesmerizing evening aarti.',
        time: '3 days ago',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=ISKCON+Temple+Bangalore',
  },
  {
    id: 'blr-restaurant-1',
    name: 'Vidyarthi Bhavan',
    category: 'restaurant',
    rating: 4.5,
    userRatingsTotal: 49500,
    priceLevel: 1,
    address: '32, Gandhi Bazaar Main Rd, Basavanagudi, Bengaluru, Karnataka 560004',
    location: { lat: 12.9452, lng: 77.5709 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1589301760014-d929f3979dbc?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Basavanagudi, Bengaluru',
    cuisineType: 'Traditional Karnataka South Indian',
    isVegetarian: true,
    openingHours: ['Saturday - Thursday: 6:30 AM – 11:30 AM, 2:00 PM – 8:00 PM (Closed Friday)'],
    amenities: ['Heritage Since 1943', 'Crispy Ghee Masala Dosa', 'Filter Coffee', 'Pure Veg'],
    reviews: [
      {
        author: 'Gautam Rao',
        rating: 5,
        text: 'Heritage eatery operating for 80+ years. Watching the waiters carry stacks of 20 dosas balanced on one arm is pure art!',
        time: '1 week ago',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=Vidyarthi+Bhavan+Bangalore',
  },
  {
    id: 'blr-cafe-1',
    name: 'Third Wave Coffee - Koramangala',
    category: 'cafe',
    rating: 4.6,
    userRatingsTotal: 11200,
    priceLevel: 2,
    address: '80 Feet Rd, 4th Block, Koramangala, Bengaluru, Karnataka 560034',
    location: { lat: 12.9345, lng: 77.6253 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1498804103079-a6351b050096?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Koramangala, Bengaluru',
    openingHours: ['Monday - Sunday: 7:30 AM – 1:00 AM'],
    amenities: ['High Speed Wi-Fi', 'Workstation Seating', 'Single Origin Pour Overs', 'Pet Friendly'],
    reviews: [
      {
        author: 'Sneha Patel',
        rating: 5,
        text: 'Perfect startup co-working atmosphere with plugs at every table and stellar artisanal flat whites.',
        time: 'Yesterday',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=Third+Wave+Coffee+Koramangala',
  },
  {
    id: 'blr-hotel-1',
    name: 'The Leela Palace Bengaluru',
    category: 'hotel',
    rating: 4.9,
    userRatingsTotal: 22400,
    priceLevel: 4,
    address: '23, HAL Old Airport Rd, HAL 2nd Stage, Kodihalli, Bengaluru, Karnataka 560008',
    location: { lat: 12.9606, lng: 77.6484 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1542314831-068cd1dbfeeb?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'HAL Airport Rd, Bengaluru',
    openingHours: ['24/7 Front Desk'],
    amenities: ['Royal Mysore Architecture', 'Lush Gardens', 'Luxury Spa', 'Citrus All Day Dining', 'Heated Pool'],
    reviews: [
      {
        author: 'Rohan Mehta',
        rating: 5,
        text: 'Magnificent architecture modeled after the Royal Palace of Mysore. Lush 7-acre gardens right inside the city.',
        time: '4 days ago',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=The+Leela+Palace+Bengaluru',
  },

  // ================= VARANASI =================
  {
    id: 'vns-temple-1',
    name: 'Kashi Vishwanath Temple & Corridor',
    category: 'temple',
    rating: 4.9,
    userRatingsTotal: 102400,
    address: 'Lahori Tola, Varanasi, Uttar Pradesh 221001',
    location: { lat: 25.3109, lng: 83.0107 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1561361513-2d000a50f0dc?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Ghats, Varanasi',
    openingHours: ['Monday - Sunday: 3:00 AM – 11:00 PM (Mangala Aarti 3:00 AM)'],
    amenities: ['Direct Ganga Corridor', 'Locker Facility', 'VIP Sugam Darshan', 'Wheelchair Facility'],
    reviews: [
      {
        author: 'Manoj Tiwari',
        rating: 5,
        text: 'One of the 12 sacred Jyotirlingas. The newly renovated corridor directly connects the Ganga river ghats to the sanctum sanctorum.',
        time: '2 days ago',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=Kashi+Vishwanath+Temple+Varanasi',
  },
  {
    id: 'vns-cafe-1',
    name: 'Brown Bread Bakery & Rooftop Cafe',
    category: 'cafe',
    rating: 4.4,
    userRatingsTotal: 8400,
    priceLevel: 2,
    address: 'D 25/42, Ganga Mahal, Pandey Ghat, Varanasi, Uttar Pradesh 221001',
    location: { lat: 25.3045, lng: 83.0075 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1559925393-8be0ec4767c8?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Pandey Ghat, Varanasi',
    openingHours: ['Monday - Sunday: 7:00 AM – 10:30 PM'],
    amenities: ['Ganga River View Rooftop', 'Organic European Bakery', 'German Breads', 'Live Indian Classical Music'],
    reviews: [
      {
        author: 'Elena Rostova',
        rating: 5,
        text: 'Peaceful oasis right by Pandey Ghat. Outstanding rooftop views of the sacred Ganges and delicious organic breakfast.',
        time: '5 days ago',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=Brown+Bread+Bakery+Varanasi',
  },

  // ================= DELHI =================
  {
    id: 'del-temple-1',
    name: 'Akshardham Temple',
    category: 'temple',
    rating: 4.8,
    userRatingsTotal: 94000,
    address: 'Noida Mor, Pandav Nagar, New Delhi, Delhi 110092',
    location: { lat: 28.6127, lng: 77.2773 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Pandav Nagar, Delhi',
    openingHours: ['Tuesday - Sunday: 9:30 AM – 8:00 PM (Closed Monday)'],
    amenities: ['Musical Water Fountain Show', 'Boat Ride Exhibition', 'Huge Garden', 'Pure Veg Food Court'],
    reviews: [
      {
        author: 'Amitabh Sen',
        rating: 5,
        text: 'Architectural wonder of modern India. The Sahaj Anand water show at night is truly world-class.',
        time: '3 days ago',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=Akshardham+Temple+Delhi',
  },
  {
    id: 'del-restaurant-1',
    name: 'Karim\'s - Jama Masjid Historic',
    category: 'restaurant',
    rating: 4.4,
    userRatingsTotal: 51200,
    priceLevel: 2,
    address: '16, Gali Kababian, Jama Masjid, Old Delhi, Delhi 110006',
    location: { lat: 28.6507, lng: 77.2334 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1544025162-d76694265947?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Jama Masjid, Old Delhi',
    cuisineType: 'Historic Mughal Cuisine',
    isVegetarian: false,
    openingHours: ['Monday - Sunday: 9:00 AM – 1:00 AM'],
    amenities: ['Mutton Burra Kebab', 'Mutton Korma', 'Khameeri Roti', 'Historic Landmark'],
    reviews: [
      {
        author: 'Farhan Zaidi',
        rating: 5,
        text: 'Serving since 1913. The Mutton Burra and Nihari with fresh Khameeri Roti are the absolute pinnacle of Old Delhi culinary heritage.',
        time: '1 week ago',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=Karims+Jama+Masjid+Old+Delhi',
  },

  // ================= MUMBAI =================
  {
    id: 'mum-temple-1',
    name: 'Siddhivinayak Temple',
    category: 'temple',
    rating: 4.8,
    userRatingsTotal: 86500,
    address: 'SK Bole Rd, Prabhadevi, Mumbai, Maharashtra 400028',
    location: { lat: 19.0168, lng: 72.8304 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1609766857041-ed402ea8069a?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Prabhadevi, Mumbai',
    openingHours: ['Wednesday - Monday: 5:30 AM – 9:50 PM, Tuesdays: 3:15 AM – 10:00 PM'],
    amenities: ['Gold Sanctum', 'Modak Counter', 'VIP Darshan Pass', 'Live CCTV Aarti'],
    reviews: [
      {
        author: 'Shirish Kulkarni',
        rating: 5,
        text: 'Historic shrine dedicated to Lord Ganesha. Very high spiritual energy, especially during Tuesday Kakad Aarti.',
        time: 'Yesterday',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=Siddhivinayak+Temple+Mumbai',
  },
  {
    id: 'mum-hotel-1',
    name: 'The Taj Mahal Palace, Mumbai',
    category: 'hotel',
    rating: 4.9,
    userRatingsTotal: 39500,
    priceLevel: 4,
    address: 'Apollo Bunder, Colaba, Mumbai, Maharashtra 400001',
    location: { lat: 18.9217, lng: 72.8332 },
    isOpen: true,
    photos: [
      'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
    ],
    vicinity: 'Colaba, Mumbai',
    openingHours: ['24/7 Luxury Service'],
    amenities: ['Gateway of India View', 'Sea Lounge High Tea', 'Historic Heritage Wing', 'Olympic-size Pool'],
    reviews: [
      {
        author: 'David Harrison',
        rating: 5,
        text: 'The iconic grande dame of Mumbai hospitality facing the Arabian Sea and Gateway of India. Unrivaled hospitality and charm.',
        time: '4 days ago',
      }
    ],
    googleMapsUrl: 'https://maps.google.com/?q=The+Taj+Mahal+Palace+Mumbai',
  }
];

/**
 * Helper to generate synthetic nearby places if the user selects coordinates outside our curated cities
 * and Google Places API is not active, ensuring the user always sees realistic, category-accurate places.
 */
export function generateLocalFallbackPlaces(
  centerLat: number,
  centerLng: number,
  category: string
): Place[] {
  const categories = category === 'all' 
    ? ['temple', 'restaurant', 'hotel', 'cafe'] 
    : [category];

  const results: Place[] = [];

  const templates: Record<string, Array<{ name: string; cuisine?: string; isVeg?: boolean; amenities: string[]; photo: string }>> = {
    temple: [
      {
        name: 'Sri Venkateswara Swamy Temple',
        amenities: ['Darshan Queue', 'Shoe Stand', 'Prasadam', 'Peaceful Courtyard'],
        photo: 'https://images.unsplash.com/photo-1590076212472-a636368d408c?auto=format&fit=crop&w=800&q=80',
      },
      {
        name: 'Hanuman Mandir & Meditation Centre',
        amenities: ['Morning Aarti', 'Meditation Hall', 'Sacred Tree', 'Spiritual Library'],
        photo: 'https://images.unsplash.com/photo-1582510003544-4d00b7f74220?auto=format&fit=crop&w=800&q=80',
      },
      {
        name: 'Sri Shiva Parvathi Temple',
        amenities: ['Abhishekam Facility', 'Navagraha Sannidhi', 'Car Parking'],
        photo: 'https://images.unsplash.com/photo-1609766857041-ed402ea8069a?auto=format&fit=crop&w=800&q=80',
      }
    ],
    restaurant: [
      {
        name: 'Royal Spice Fine Dining Restaurant',
        cuisine: 'North Indian & Mughlai',
        isVeg: false,
        amenities: ['AC Family Dining', 'Valet Parking', 'Buffet Spread', 'Craft Mocktails'],
        photo: 'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4?auto=format&fit=crop&w=800&q=80',
      },
      {
        name: 'Udupi Sri Krishna Bhavan',
        cuisine: 'Authentic South Indian Pure Veg',
        isVeg: true,
        amenities: ['Pure Veg', 'Fresh Filter Coffee', 'Masala Dosa', 'Fast Dining'],
        photo: 'https://images.unsplash.com/photo-1610192244261-3f33de3f55e4?auto=format&fit=crop&w=800&q=80',
      },
      {
        name: 'The Olive Branch Bistro',
        cuisine: 'Continental & Italian',
        isVeg: false,
        amenities: ['Woodfire Pizza', 'Alfresco Seating', 'Live Acoustic Music'],
        photo: 'https://images.unsplash.com/photo-1555396273-367ea4eb4db5?auto=format&fit=crop&w=800&q=80',
      }
    ],
    hotel: [
      {
        name: 'The Grand Heritage Grand Hotel & Suites',
        amenities: ['Swimming Pool', 'Spa & Wellness', '24/7 Room Service', 'Free High-Speed Wi-Fi', 'Gym'],
        photo: 'https://images.unsplash.com/photo-1566073771259-6a8506099945?auto=format&fit=crop&w=800&q=80',
      },
      {
        name: 'Bloom Boutique City Center Hotel',
        amenities: ['CloudBeds', 'Complimentary Breakfast', 'Work Pods', 'Metro Proximity'],
        photo: 'https://images.unsplash.com/photo-1582719508461-905c673771fd?auto=format&fit=crop&w=800&q=80',
      },
      {
        name: 'Comfort Residency & Lodge',
        amenities: ['Budget Friendly', '24h Check-in', 'AC Rooms', 'Travel Desk'],
        photo: 'https://images.unsplash.com/photo-1520250497591-112f2f40a3f4?auto=format&fit=crop&w=800&q=80',
      }
    ],
    cafe: [
      {
        name: 'Artisan Roastery & Bakehouse',
        amenities: ['Specialty Coffee', 'Sourdough Bakery', 'Power Outlets at Tables', 'Fast Wi-Fi'],
        photo: 'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=800&q=80',
      },
      {
        name: 'The Garden Tea & Coffee Lounge',
        amenities: ['Lush Patio', 'Cold Brews', 'Handcrafted Pastries', 'Pet Friendly'],
        photo: 'https://images.unsplash.com/photo-1554118811-1e0d58224f24?auto=format&fit=crop&w=800&q=80',
      },
      {
        name: 'Chai Point & Desi Snacks Hub',
        amenities: ['Ginger & Masala Chai', 'Samosa & Bun Maska', 'Quick Counter'],
        photo: 'https://images.unsplash.com/photo-1576092768241-dec231879fc3?auto=format&fit=crop&w=800&q=80',
      }
    ]
  };

  // Generate 2-3 items around the center
  let counter = 1;
  for (const cat of categories) {
    const pool = templates[cat] || templates.cafe;
    for (let i = 0; i < pool.length; i++) {
      const item = pool[i];
      // Offset slightly (0.005 to 0.02 deg ~ 500m to 2.5km)
      const angle = (counter * 67 * Math.PI) / 180;
      const distOffset = 0.005 + (i * 0.007);
      const lat = centerLat + Math.cos(angle) * distOffset;
      const lng = centerLng + Math.sin(angle) * distOffset;

      results.push({
        id: `local-${cat}-${counter++}`,
        name: item.name,
        category: cat as any,
        rating: +(4.2 + (i % 3) * 0.3).toFixed(1),
        userRatingsTotal: 350 + i * 420,
        address: `Near City Center, Local Zone ${i + 1}`,
        location: { lat, lng },
        distanceKm: +(distOffset * 111).toFixed(1),
        isOpen: true,
        priceLevel: cat === 'temple' ? undefined : (1 + (i % 3)),
        photos: [item.photo],
        vicinity: 'Local Neighborhood',
        phoneNumber: '+91 98765 43210',
        openingHours: ['Monday - Sunday: 8:00 AM – 10:00 PM'],
        cuisineType: item.cuisine,
        isVegetarian: item.isVeg,
        amenities: item.amenities,
        googleMapsUrl: `https://www.google.com/maps/search/?api=1&query=${lat},${lng}`,
      });
    }
  }

  return results;
}
