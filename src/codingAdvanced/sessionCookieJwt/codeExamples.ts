export const createSessionCode = `var tokenBytes = RandomNumberGenerator.GetBytes(32);
var sessionToken = Convert.ToHexString(tokenBytes);
var expiresAt = DateTime.UtcNow.AddDays(30);

var session = new Session
{
    AccountId = account.Id,
    TokenHash = ComputeSha256(sessionToken),
    ExpiresAt = expiresAt
};
database.Sessions.Add(session);
await database.SaveChangesAsync();

var cookieOptions = new CookieOptions
{
    HttpOnly = true,
    Secure = true,
    SameSite = SameSiteMode.Lax,
    Expires = expiresAt
};
Response.Cookies.Append("session", sessionToken, cookieOptions);`

export const readSessionCode = `var sessionToken = Request.Cookies["session"] ?? "";
var tokenHash = ComputeSha256(sessionToken);
var session = await database.Sessions.SingleOrDefaultAsync(candidate => candidate.TokenHash == tokenHash);
if (session is null || session.ExpiresAt < DateTime.UtcNow)
{
    return Unauthorized();
}`

export const createJwtCode = `// signingKey is a SecurityKey made from a secret that only the server knows.
var tokenDescriptor = new SecurityTokenDescriptor
{
    Issuer = "https://example.com",
    Audience = "https://api.example.com",
    Claims = new Dictionary<string, object>
    {
        ["sub"] = "5",
        ["role"] = "customer"
    },
    Expires = DateTime.UtcNow.AddMinutes(10),
    SigningCredentials = new SigningCredentials(signingKey, SecurityAlgorithms.HmacSha256)
};
var tokenHandler = new JsonWebTokenHandler();
var accessToken = tokenHandler.CreateToken(tokenDescriptor);`

export const validateJwtCode = `var validationParameters = new TokenValidationParameters
{
    ValidIssuer = "https://example.com",
    ValidAudience = "https://api.example.com",
    IssuerSigningKey = signingKey,
    ValidAlgorithms = [SecurityAlgorithms.HmacSha256]
};
var validationResult = await tokenHandler.ValidateTokenAsync(accessToken, validationParameters);
if (!validationResult.IsValid)
{
    return Unauthorized();
}`

export const revokeSessionsCode = `var accountSessions = await database.Sessions
    .Where(session => session.AccountId == account.Id)
    .ToListAsync();
database.Sessions.RemoveRange(accountSessions);
await database.SaveChangesAsync();`

export const jwtContent = `Header
{ "alg": "HS256", "typ": "JWT" }

Payload
{
  "aud": "https://api.example.com",
  "iss": "https://example.com",
  "exp": 1798706047,
  "sub": "5",
  "role": "customer",
  "iat": 1798705447,
  "nbf": 1798705447
}`
