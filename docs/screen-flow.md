# Screen flow

This diagram shows how you move between the screens of the app.

```mermaid
flowchart TD
    Welcome["Welcome<br/>src/app/index.jsx"]
    Login["Login<br/>src/app/login.jsx"]
    Register["Register<br/>src/app/register.jsx"]

    subgraph Protected["Needs a logged in user"]
        Home["Home tab<br/>(tabs)/index.jsx"]
        Profile["Profile tab<br/>(tabs)/profile.jsx"]
        Details["Outing details<br/>outing/[id].jsx"]
        AddForm["New outing<br/>outing/form.jsx"]
        EditForm["Edit outing<br/>outing/form.jsx?id="]
        NotFound["Outing not found"]
    end

    Welcome -- "Get started (push)" --> Login
    Login -- "No account? Register (replace)" --> Register
    Register -- "Already have an account? Log in (replace)" --> Login
    Login -- "valid login (replace)" --> Home
    Register -- "account created and logged in (replace)" --> Home

    Home <-- "tab bar" --> Profile
    Profile -- "Log out and confirm (replace)" --> Login

    Home -- "tap a card (push with id)" --> Details
    Home -- "New outing or Pitch an outing (push)" --> AddForm
    Home -- "Clear filters, pull to refresh" --> Home

    Details -- "Edit, owner only (push with id)" --> EditForm
    Details -- "Delete, owner only, confirm, then back" --> Home
    Details -- "RSVP buttons (stays here)" --> Details
    Details -- "unknown id" --> NotFound
    NotFound -- "Back" --> Home

    AddForm -- "Add outing, tap OK, then back" --> Home
    EditForm -- "Save changes, tap OK, then back" --> Details
    EditForm -- "unknown id" --> NotFound

    Protected -. "no user, or the server answered 401 (Redirect)" .-> Login
```

Push is the normal way of going forward. The Android back button takes you back to the screen before.

Replace removes the old screen, so you can't go back to it. Login and Register switch between each other with replace, so the back button doesn't bounce between them. After a successful login or register the whole stack is cleared, so pressing back on Home closes the app instead of going back to the login screen. After logging out, pressing back doesn't take you back into the app.

The back buttons in the app go to the previous screen if there is one. If there isn't, they take you to Home.

The dotted line shows the auth redirects. The tabs layout, the details screen and the form all read `user` from AuthContext, and if there is no user they render `<Redirect href="/login" />`. When a request to the API answers 401, for example because the token expired after one hour, OutingsContext calls `logout()`. That clears the user, so the same redirect sends you to the login screen.

Edit and Delete are only shown to the person who created the outing.
