---
slug: "understanding-authentication-oauth"
title: "Understanding Authentication: A Simple Dive into OAuth 2.0"
description: "Explore how authentication works from basic password-based login to modern, secure methods like OAuth 2.0. A practical guide with code examples for building secure authentication."
excerpt: "Explore how authentication works, from basic password-based login to modern, secure methods like OpenID Connect, through the lens of a simple library app."
excerptHome: "Explore how authentication works from basic password-based login to modern, secure methods like OpenID Connect."
pubDate: 2025-08-01
readingTime: "4 min read"
category: technical
tags:
  - "Authentication"
  - "OAuth 2.0"
  - "Security"
  - "Python"
image: "/assets/images/understanding-authentication-oauth/delegated-sign-in-poster.png"
imageAlt: "Diagram of a library site that delegates sign-in to friendsstartup.com: browser, auth middleware, identity provider, session and books database."
draft: false
---
In this article, we'll explore how authentication works through the lens of a simple library app. We'll go from basic password-based login to modern, secure methods like OpenID Connect. You can find the source code at [https://github.com/niketansrane/auth101](https://github.com/niketansrane/auth101).

<video src="/assets/images/understanding-authentication-oauth/delegated-sign-in.mp4" poster="/assets/images/understanding-authentication-oauth/delegated-sign-in-poster.png" autoplay loop muted playsinline controls style="width:100%;height:auto;border-radius:8px" aria-label="Animated diagram of delegated sign-in. Two employees open the library site. The auth middleware redirects each to friendsstartup.com, which checks credentials. alias3 is verified, gets a session and sees their books. alias7's credentials fail, no identity comes back, and alias7 is not logged in."></video>

_One illustrative sign-in. Two employees open the library site at the same time. The middleware sends each one to friendsstartup.com to sign in. alias3 gets a session and sees their books. alias7's credentials fail, so no identity comes back and the library never logs them in. Names and books are examples._

## 1\. The library problem

Let's say you run a little library in your hometown and you want to keep track of:

-   who borrowed which books
-   when they borrowed them
-   return due dates
-   contact details like name and address

So you decide to build a small website for it. From here on, I use the words "library" and "website" to mean the same thing.

In your library, a user's digital identity could be as simple as their name, phone number and address. Whenever someone logs into your library, they should be able to see:

-   all the books they borrowed
-   when to return them

## 2\. Shared secrets

Now every time a user logs in, the website has to fetch all the books that user borrowed and show them on the page.

How do you make sure the page shows only that user's books? And how do you know the user really is who they claim to be, and not someone else?

The simplest approach is for you (the library) and each user to agree on a shared secret of some kind.

Each time a user logs in, they present the shared secret. The website is like, "You have the secret that only you and I could know, so I'll let you in. Here are the books you borrowed from the library." In this case, the website authenticated the user.

Almost always, the shared secret is what we call a password. In a typical flow, a user signs up on your website with a username and a password. You do not store the plain password. If you did, and someone broke into your storage, the attacker would get the passwords of all your users. Instead, you run the password through a one-way hash function and store only the hash.

After that, each time the user logs in, you hash the password they type and compare it with the stored hash. If they match, you let them in.

This is called **password-based authentication**.

Here is an implementation in Python with the bcrypt library:

```python
import bcrypt

def hash_password(password: str) -> bytes:
    """
    Hash the plaintext password using bcrypt with salt.
    """
    return bcrypt.hashpw(password.encode(), bcrypt.gensalt())

def verify_password(password: str, hashed_pwd: bytes) -> bool:
    """
    Validate if the given password (after hashing) will match with `hashed`.
    """
    return bcrypt.checkpw(password.encode(), hashed_pwd)

# Example.py
password = "ilovebooks"
hashed_pwd = hash_password(password)
print(hashed_pwd) # outputs => b'$2b$12$mWaihxsvGxYNwzq4Ueozu.hgvjVC5dIKFX...'
print(verify_password("ilovebooks", hashed_pwd)) # outputs => True
print(verify_password("idonotlovebooks", hashed_pwd)) # outputs => False
```

## 3\. Delegated/federated authentication

So far so good. Now let's say a friend of yours runs a startup, and he wants all his employees to use your library. But he does not like the idea of each employee creating a separate account with a new password. He wants people from his company (@friendsstartup.com) to log in with their existing credentials.

This is a classic case of a user signing in at one place (friendsstartup.com), then showing proof of that sign-in at another place to get access. This is called federated authentication.

So the front end now gets a second login option: "Sign in with friendsstartup.com".

If the user picks that option, your auth middleware redirects them to friendsstartup.com and says, "Can you please authenticate this user for me? Once you're done, please share their email and name with me."

(There are some prerequisites to handle with friendsstartup.com beforehand, but let's skip those for now.)

The protocol behind this is OpenID Connect (OIDC). OpenID is just what the name suggests. Open + ID => Open (standard) protocol for identification. OIDC is built on top of OAuth 2.0. OAuth 2.0 on its own only handles authorization (what an app is allowed to access), and OIDC adds the authentication part (who the user is).

So instead of saving a username and password in your auth database, you receive identity information from friendsstartup.com. In effect, it says, "I have verified this user, and their ID is alias3@friendsstartup.com." You can then use this information to log the user in and show their books.

Rather than managing user credentials yourself, you delegate that job to a trusted provider (friendsstartup.com, or even Google or Microsoft).

In this article, we went from shared secrets to secure, federated login with OpenID Connect.

In the next article, I'll walk you through the actual implementation code. We'll set up password-based login and integrate OpenID Connect in a FastAPI app, step by step.

Stay tuned!
