# Auth-Gated App Testing Playbook

## Step 1: Create Test User & Session
```bash
mongosh --eval "
use('test_database');
var userId = 'test-user-' + Date.now();
var sessionToken = 'test_session_' + Date.now();
db.users.insertOne({
  user_id: userId,
  email: 'test.user.' + Date.now() + '@example.com',
  name: 'Test User',
  role: 'patient',
  picture: 'https://via.placeholder.com/150',
  height: 170, weight: 70, dob: '1990-01-01', gender: 'male',
  blood_type: 'O+', allergies: 'None',
  location: {city: 'New York', country: 'US', lat: 40.7, lng: -74.0},
  currency: {code: 'USD', symbol: '$', rate: 1},
  is_banned: false, is_soft_banned: false, profile_complete: true,
  auth_type: 'manual', password_hash: '',
  created_at: new Date().toISOString()
});
db.user_sessions.insertOne({
  user_id: userId,
  session_token: sessionToken,
  expires_at: new Date(Date.now() + 7*24*60*60*1000).toISOString(),
  created_at: new Date().toISOString()
});
print('Session token: ' + sessionToken);
print('User ID: ' + userId);
"
```

## Step 2: Test Backend API
```bash
API_URL=$(grep REACT_APP_BACKEND_URL /app/frontend/.env | cut -d '=' -f2)
curl -X GET "$API_URL/api/auth/me" -H "Authorization: Bearer YOUR_SESSION_TOKEN"
```

## Step 3: Browser Testing
```python
await page.context.add_cookies([{
    "name": "session_token",
    "value": "YOUR_SESSION_TOKEN",
    "domain": "your-app.com",
    "path": "/",
    "httpOnly": True,
    "secure": True,
    "sameSite": "None"
}]);
await page.goto("https://your-app.com/patient/dashboard");
```

## Checklist
- User document has user_id field
- Session user_id matches user's user_id exactly
- All queries use {"_id": 0} projection
- API returns user data (not 401/404)
- Dashboard loads without redirect to login
