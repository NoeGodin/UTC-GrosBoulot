export const inscriptionTemplate = (userData) => {
  const { firstName, lastName, email } = userData;
  const currentDateTime = new Date().toLocaleString();

  const htmlTemplate = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #f4f4f4; padding: 10px; text-align: center; }
    .content { padding: 20px; }
    .footer { font-size: 0.8em; color: #666; text-align: center; }
    .highlight { font-weight: bold; color: #007bff; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Confirmation d'inscription</h1>
    </div>
    <div class="content">
      <p>Bonjour <span class="highlight">${firstName} ${lastName}</span>,</p>
      <p>Votre compte a été créé avec succès.</p>
      <p>Email : <span class="highlight">${email}</span></p>
      <p>Date d'inscription : <span class="highlight">${currentDateTime}</span></p>
    </div>
    <div class="footer">
      <p>Bienvenue sur notre plateforme !</p>
    </div>
  </div>
</body>
</html>
  `;

  const textTemplate = `
Confirmation d'inscription

Bonjour ${firstName} ${lastName},

Votre compte a été créé avec succès.

Email : ${email}
Date d'inscription : ${currentDateTime}

Bienvenue sur notre plateforme !
  `;

  return { html: htmlTemplate, text: textTemplate };
};

export const addOrganisationValidatedTemplate = (organisationRequest) => {
  const { siren, name, requester } = organisationRequest;
  const currentDateTime = new Date().toLocaleString();

  const htmlTemplate = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #f4f4f4; padding: 10px; text-align: center; }
    .content { padding: 20px; }
    .footer { font-size: 0.8em; color: #666; text-align: center; }
    .highlight { font-weight: bold; color: #007bff; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Organisation Validée</h1>
    </div>
    <div class="content">
      <p>Bonjour <span class="highlight">${requester}</span>,</p>
      <p>Votre organisation <span class="highlight">${name}</span> a été validée avec succès.</p>
      <p>Siren : <span class="highlight">${siren}</span></p>
      <p>Date de validation : <span class="highlight">${currentDateTime}</span></p>
    </div>
    <div class="footer">
      <p>Félicitations pour l'ajout de votre organisation !</p>
    </div>
  </div>
</body>
</html>
  `;

  const textTemplate = `
Organisation Validée

Bonjour ${requester},

Votre organisation ${name} a été validée avec succès.

Siren : ${siren}
Date de validation : ${currentDateTime}

Félicitations pour l'ajout de votre organisation !
  `;

  return { html: htmlTemplate, text: textTemplate };
};

export const becomeRecruiterTemplate = (requestData) => {
  const { organisationSiren, email } = requestData;
  const currentDateTime = new Date().toLocaleString();

  const htmlTemplate = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #f4f4f4; padding: 10px; text-align: center; }
    .content { padding: 20px; }
    .footer { font-size: 0.8em; color: #666; text-align: center; }
    .highlight { font-weight: bold; color: #007bff; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Adhésion à l'Organisation Confirmée</h1>
    </div>
    <div class="content">
      <p>Bonjour <span class="highlight">${email}</span>,</p>
      <p>Votre adhésion à l'organisation ayant le siren<span class="highlight">${organisationSiren}</span> a été validée.</p>
      <p>Email : <span class="highlight">${email}</span></p>
      <p>Date de validation : <span class="highlight">${currentDateTime}</span></p>
    </div>
    <div class="footer">
      <p>Bienvenue dans votre nouvelle organisation !</p>
    </div>
  </div>
</body>
</html>
  `;

  const textTemplate = `
Adhésion à l'Organisation Confirmée

Bonjour ${email},

Votre adhésion à l'organisation ayant le siren ${organisationSiren} a été validée.

Email : ${email}
Date de validation : ${currentDateTime}

Bienvenue dans votre nouvelle organisation !
  `;

  return { html: htmlTemplate, text: textTemplate };
};

export const adminRightValidatedTemplate = (userData) => {
  const { firstName, lastName, email } = userData;
  const currentDateTime = new Date().toLocaleString();

  const htmlTemplate = `
<!DOCTYPE html>
<html lang="fr">
<head>
  <meta charset="UTF-8">
  <style>
    body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
    .container { max-width: 600px; margin: 0 auto; padding: 20px; }
    .header { background-color: #f4f4f4; padding: 10px; text-align: center; }
    .content { padding: 20px; }
    .footer { font-size: 0.8em; color: #666; text-align: center; }
    .highlight { font-weight: bold; color: #007bff; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Droits Administrateur Accordés</h1>
    </div>
    <div class="content">
      <p>Bonjour <span class="highlight">${firstName} ${lastName}</span>,</p>
      <p>Vos droits administrateur ont été accordés.</p>
      <p>Email : <span class="highlight">${email}</span></p>
      <p>Date de validation : <span class="highlight">${currentDateTime}</span></p>
    </div>
    <div class="footer">
      <p>Vous avez maintenant un accès administrateur complet.</p>
    </div>
  </div>
</body>
</html>
  `;

  const textTemplate = `
Droits Administrateur Accordés

Bonjour ${firstName} ${lastName},

Vos droits administrateur ont été validés.

Email : ${email}
Date de validation : ${currentDateTime}

Vous avez maintenant un accès administrateur complet.
  `;

  return { html: htmlTemplate, text: textTemplate };
};
