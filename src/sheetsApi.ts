import { getAccessToken } from './auth';

export async function exportToSpreadsheet(
  title: string, 
  sheet1Name: string, 
  sheet1Data: any[][], 
  sheet2Name: string, 
  sheet2Data: any[][]
) {
  const token = await getAccessToken();
  if (!token) {
    throw new Error('Not authenticated with Google');
  }

  // 1. Create a new spreadsheet with two sheets
  const createRes = await fetch('https://sheets.googleapis.com/v4/spreadsheets', {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      properties: {
        title: title
      },
      sheets: [
        {
          properties: {
            title: sheet1Name
          }
        },
        {
          properties: {
            title: sheet2Name
          }
        }
      ]
    })
  });
  
  if (!createRes.ok) {
    throw new Error('Failed to create spreadsheet');
  }

  const spreadsheet = await createRes.json();
  const spreadsheetId = spreadsheet.spreadsheetId;

  // 2. Write data to Sheet 1
  const updateRes1 = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${sheet1Name}!A1:append?valueInputOption=USER_ENTERED`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      values: sheet1Data
    })
  });

  if (!updateRes1.ok) {
    throw new Error('Failed to write data to ' + sheet1Name);
  }

  // 3. Write data to Sheet 2
  const updateRes2 = await fetch(`https://sheets.googleapis.com/v4/spreadsheets/${spreadsheetId}/values/${sheet2Name}!A1:append?valueInputOption=USER_ENTERED`, {
    method: 'POST',
    headers: {
      'Authorization': `Bearer ${token}`,
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({
      values: sheet2Data
    })
  });

  if (!updateRes2.ok) {
    throw new Error('Failed to write data to ' + sheet2Name);
  }

  return spreadsheet.spreadsheetUrl;
}
