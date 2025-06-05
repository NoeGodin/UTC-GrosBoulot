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
  // We should not redirect 301
  // because doing so will make the brower redirect there
  // by itself, without hidding the controller.
  if (user.isAdmin) {
    res.redirect("/user");
  } else if (user.recruiterOrganisationSiren) {
    res.redirect("/offer");
  } else {
    res.redirect("/offer");
  }
};

export const makeHtmlId = (s) => {
  String(s)
    .toLowerCase()
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9\-_]/g, '')
    .replace(/^-+|-+$/g, ''); 
}

export const standardHandleErrors = (res, error) => {
  const status = error.message.includes("not found") ? 404 : 400;
  return res.status(status).render("error", { message: error.message });
};

export const getUserType = (user) => {
  if (!user)
      return "unregistered";

  if (user.isAdmin)
    return "backoffice";

  if (user.recruiterOrganisationSiren)
    return "recruteur";

  return "normal";
};