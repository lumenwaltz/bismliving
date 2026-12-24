// The organisation as the homepage's structured data describes it
// (src/pages/index.astro, the LocalBusiness block). Used as the publisher and
// author of blog articles. Keep in step with the homepage if either changes.
export const ORGANIZATION = {
  '@type': ['LocalBusiness', 'MedicalBusiness'],
  name: 'Bism Supported Living, LLC',
  alternateName: ['Bism', 'Bism SLS', 'Bism Supported Living'],
  url: 'https://bismliving.com',
  logo: 'https://bismliving.com/logo/bism-full.png',
  email: 'info@bismliving.com',
  telephone: '+1-207-518-1374',
  address: {
    '@type': 'PostalAddress',
    streetAddress: '201 N Brand Blvd, Suite #200',
    addressLocality: 'Glendale',
    addressRegion: 'CA',
    postalCode: '91203',
    addressCountry: 'US',
  },
  identifier: {
    '@type': 'PropertyValue',
    propertyID: 'FDLRC Vendor Number',
    value: 'PD4210',
  },
} as const;

// The author named in full on each article (the organisation itself; a person
// is named only as an article's reviewedBy).
export const AUTHOR = {
  '@type': 'Organization',
  name: ORGANIZATION.name,
  alternateName: ORGANIZATION.alternateName,
  url: ORGANIZATION.url,
  logo: ORGANIZATION.logo,
} as const;
