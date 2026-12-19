# Admin portal guide

## Put it on your website (once)
1. Extract the zip file.
2. Open https://github.com/karuna587/my-first-website and choose **Add file > Upload files**.
3. Drag in all the extracted files (not the zip itself), then choose **Commit changes**. `index.html` is replaced; your photos stay as they are.
4. Wait 1 to 2 minutes, open your website and choose **Log In** at the top right.

## Create your GitHub key (once)
The portal asks for this key the first time you publish.
1. Open https://github.com/settings/personal-access-tokens/new
2. Enter a name and an expiry date.
3. Repository access: **Only select repositories**, then `my-first-website`.
4. Permissions: add **Contents** and set it to **Read and write**.
5. Generate the token, copy it and keep it somewhere private. Never upload it to GitHub or send it to anyone.

## Change the website
1. Log in and click a section in the preview.
2. Edit it and choose **Save**. This is a draft that only you can see.
3. Choose **Publish to website**. Visitors see it in about 1 to 2 minutes.

## Pages
Every page has the same top bar, logo, menu, footer and contact details. Only the middle part changes.
- **Fill a page:** choose it under **Pages** on the left, then add Text, Photo, Photo gallery, Table, Links or PDF files.
- **New page:** choose **Add new page**, or add a new name in **Logo and menu**, **Top bar** or **Footer and contact**. A name without an address gets its own page when you save.
- **Link to a page:** use the **Page** button beside any web address. To open another website instead, paste its full address (https://...).
- **Delete a page:** open it and choose **Delete page**.

## Menu drop-downs
1. Choose About Us, Resources, Services or Contact Us under **Pages**.
2. Add a part, such as Text, and give it a heading, such as Library Hours.
3. Save. The heading shows under that menu name and opens as its own page. The order is the order you added them; use the arrows to change it.

A part without a heading stays on the same page as the part above it.

To put any other page in a list, open **Logo and menu** and choose **Add under** beside a menu name. Type the name and choose **Save**; its page is created for you.
On a computer the list opens when the mouse is over the menu name. On a phone, tap the menu name. A menu name with a list only opens the list; the names inside it open the pages.

## Main photos
Open **Main photos** and upload one or more. With two or more, each stays for 4 seconds and then the next slides in. Use the arrows to change the order.

## Excel sheets
Type in the sheet, paste cells copied from Excel, or use **Download as Excel**, fill in the file and **Upload Excel file**.
Keep the headings in the first row and save as `.xlsx`.
Photos pasted inside an Excel file are not read. Use the **Upload** button in that row.

## Files
- `content.json`: all the website text and lists
- `upgrade-content.js`: gives each empty menu address its own page
- `site-content.js`: puts that content on the homepage
- `login.html`, `admin.html`, `admin.css`, `admin.js`: the portal
- `exceljs.min.js`: reads and writes Excel files (ExcelJS, MIT licence)
- `uploads/`: photos added from the portal (created when you first publish one)
