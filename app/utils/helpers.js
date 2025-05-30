export const checkProperties = (object, schema) => {
  let missingAttributes = [];
  let count = 0;
  for (const key of schema) {
    if (!object.hasOwnProperty(key)) {
      missingAttributes.push(key);
      count++;
    }
  }
  if (count === 0) return undefined;
  return missingAttributes;
};

export const listToString = (list) => {
  let string = "";
  for (const item of list) {
    string += item + ", ";
  }
  return string.substring(0, string.length - 2);
};

export const loadMainPage = (res, user) => {
  const { isAdmin, recruiterOrganisationSiren } = user;
  if (isAdmin) {
    res.redirect(301, "/offer/form");
  } else if (recruiterOrganisationSiren) {
    res.redirect(301, "/offer");
  } else {
    res.redirect(301, "/offer");
  }
};

export const makeHtmlId = (s) => {
  String(str)
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9\-_]/g, '')
    .replace(/^-+|-+$/g, ''); 
}