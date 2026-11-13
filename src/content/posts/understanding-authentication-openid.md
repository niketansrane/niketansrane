---
slug: "understanding-authentication-openid"
title: "Understanding Authentication: OpenID Connect"
description: "Learn how to outsource user authentication to Microsoft using OpenID Connect with practical code examples. Understanding federated authentication and ID tokens."
excerpt: "Learn how to outsource user authentication to Microsoft using OpenID Connect. A practical guide with code examples showing how to implement federated authentication in a FastAPI application."
excerptHome: "Learn how to outsource user authentication to Microsoft using OpenID Connect with practical code examples."
pubDate: 2025-09-01
readingTime: "5 min read"
category: technical
tags:
  - "Authentication"
  - "OpenID Connect"
  - "Security"
  - "Python"
image: "/assets/images/understanding-authentication-openid/oidc-sign-in-poster.png"
imageAlt: "Diagram of the OpenID Connect authorization code flow: browser, library app, Microsoft authorize and token endpoints, and the books page."
draft: false
---
Last time, we made users sign in with yet another password to see their borrowed books in the library.

This time we'll improve on that and ask a trusted third-party authenticator (Microsoft in this case) to vouch for them. We offload the authentication, so we can focus on our critical business logic: showing overdue books to the user.

A real-world analogy is hiring a security guard to check people's IDs before they enter the library, instead of doing it yourself.

In this post we will learn how to outsource user authentication to Microsoft using OpenID Connect, which rides on the mighty OAuth2. Instead of storing credentials, we delegate the entire process to Microsoft.

The source code is here: [niketansrane/auth101](https://github.com/niketansrane/auth101)

This has a lot of moving parts, so I'll split it into sequential flows. Together they show how a web app can use OpenID Connect to sign users in.

In case you do not want the descriptive post, here is a quick diagram that shows how delegated authentication (using OpenID Connect) works.

<video src="/assets/images/understanding-authentication-openid/oidc-sign-in.mp4" poster="/assets/images/understanding-authentication-openid/oidc-sign-in-poster.png" autoplay loop muted playsinline controls style="width:100%;height:auto;border-radius:8px" aria-label="Animated diagram of an OpenID Connect sign-in. The library app redirects the browser to the Microsoft authorize endpoint with scope openid. Microsoft checks credentials and consent, then sends an authorization code to /callback. The app swaps the code for tokens at the token endpoint, sets a username cookie and serves /books. A request to /books without the cookie is sent back to the home page."></video>

_One illustrative sign-in. The library app redirects the browser to Microsoft with `scope=openid`. Microsoft checks credentials and consent, then sends an authorization code to `/callback`. The app swaps the code for tokens, sets the username cookie and serves `/books`. A request to `/books` without the cookie goes back to the home page. Values are the post's placeholders._

Remember that before any of this can happen, the library (client) has to register itself with the authorization server (Microsoft in this case) as a known client. During registration, the client gets a unique identifier and a secret. The client uses them to prove its identity when it sends requests to the token endpoint of the authorization server, mainly in the grant to token exchange flow.

It all starts when our user visits the website's home page and clicks "Sign in with Microsoft".

You will see me use the terms client and web server interchangeably. In our case the web server asks the authority for information about the user, so it acts as the client in this authorization flow.

## Authorization grant flow

When the user clicks "Sign in with Microsoft", the web server gets a request on its `microsoftlogin` endpoint. The web server (acting as the client here) follows the OAuth specification and redirects the user to the authorization endpoint of the authorization server. We need this redirect because Microsoft (the authority) is the one that asks the user for their Microsoft credentials.

The request basically says, "Hey, this user wants to sign in using Microsoft. Can you please verify this is a legit user? Once you are done, send me a code at this redirect URI."

Here is what the request looks like:

```
https://login.microsoftonline.com/common/oauth2/v2.0/authorize?
response_type=code
&client_id=XXX87a4-b7bd-45f2-a53b-b3d537d3XXX
&redirect_uri=https://auth101.azurewebsites.net/callback
&scope=openid
```

The authorization server then asks the user for their credentials. After it validates them, it shows the user a small page that says, "Hey, I have this client (xyz) who wants to sign you in. Do you consent to that?"

Once the user consents, the authorization server sends an authorization code to the redirect URI (`https://auth101.azurewebsites.net/callback`).

Our web server needs only a few lines of code for all of this.

```python
from oauthlib.oauth2 import WebApplicationClient

AUTH_ENDPOINT="https://login.microsoftonline.com/common/oauth2/v2.0/authorize"
REDIRECT_URI="https://auth101.azurewebsites.net/callback"
CLIENT_ID = "XXX87a4-b7bd-45f2-a53b-b3d537d3XXX"
SCOPE="openid"

@app.get("/microsoftlogin")
def read_login():
    web_client = WebApplicationClient(CLIENT_ID)
    request_uri = web_client.prepare_request_uri(
                     AUTH_ENDPOINT,
                     REDIRECT_URI,
                     SCOPE
                  )
    return RedirectResponse(url=request_uri, status_code=302)
```

## Grant to token exchange flow

When the web application gets the code on its `callback` endpoint, it sends the code to the token endpoint of the authorization server and says, "The user has consented to sign in to my app, and here is the proof (code). Also, I am this particular client, and here is my proof (client ID + client secret). Now please give me the tokens that say who this user is."

The request looks like this:

```
grant_type=authorization_code
&client_id=XXX87a4-b7bd-45f2-a53b-b3d537d3XXX
&client_secret="dsfd*****"
&code=1.ARoAh...
&redirect_uri=https://auth101.azurewebsites.net/callback
```

Note that the redirect URI must be the same in both requests. The authorization server checks this before it shares the token.

Implementation:

```python
from oauthlib.oauth2 import WebApplicationClient

TOKEN_URL="https://login.microsoftonline.com/common/oauth2/v2.0/authorize/oauth2/v2.0/token"
REDIRECT_URI="https://auth101.azurewebsites.net/callback"
CLIENT_ID = "XXX87a4-b7bd-45f2-a53b-b3d537d3XXX"
CLIENT_SECRET="dsfd******"

@app.get("/callback")
def callback(code: str):
    web_client = WebApplicationClient(CLIENT_ID)
    request_body = web_client.prepare_request_body(code, REDIRECT_URI, CLIENT_SECRET)

    response = requests.post(url=TOKEN_URL, data=request_body)
    web_client.parse_request_body_response(response.text)
    token = web_client.access_token

    # DECODE THE TOKEN AND GET USER INFO
    decoded = jwt.decode(token, options={"verify_signature": False})
    username = decoded.get("unique_name")
    username = decoded.get("sub") if username is None else username
```

## Session setup flow

Now that the web application has the user information, it can set a cookie with the username. Later requests in the session send this cookie, so they skip all those flows for the next X minutes.

```python
....

    decoded = jwt.decode(token, options={"verify_signature": False})
    username = decoded.get("unique_name")
    username = decoded.get("sub") if username is None else username

    response = RedirectResponse(url="/books", status_code=302)
    response.set_cookie(key="username", value=username)
    return response
```

With the cookie set, the browser makes a request to `/books`. If the cookie is present, we let Niketan in. He sees the books page, personalized with his name and a book list.

```python
@app.get("/books", response_class=HTMLResponse)
def books(request: Request):
    username = request.cookies.get("username")
    if not username:
        return RedirectResponse("/")

    books = get_random_books()
    return templates.TemplateResponse(
        "borrowed_books.html",
        {"request": request, "username": username, "books": books}
    )
```

In the next post, we will look at how OAuth (delegated authorization) works using the same example. Happy coding till then.
