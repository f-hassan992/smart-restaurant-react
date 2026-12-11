// The React app uses lowercase tags ("gluten-free"),
// the database uses capitalised tags ("Gluten-Free"). These helpers convert them.

const API_TAGS = {
  vegetarian: 'Vegetarian',
  vegan: 'Vegan',
  'gluten-free': 'Gluten-Free',
};

export const tagFromApi = (tag) => (tag || '').toLowerCase();

export const tagToApi = (tag) => API_TAGS[tag] || '';

export const tagsToApi = (tags) => tags.map(tagToApi).filter(Boolean);