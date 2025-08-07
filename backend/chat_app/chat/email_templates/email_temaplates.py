
class Templates:
    class EmailVerificationTemplate:
        subject = "Verify your email address, {fullname}"
        body = """
               <html>
                   <head>
                       <style>
                           .email-container {{
                               font-family: Arial, sans-serif;
                               background-color: #f9f9f9;
                               padding: 20px;
                               border-radius: 8px;
                               color: #333;
                               max-width: 600px;
                               margin: auto;
                           }}
                           .title {{
                               font-size: 22px;
                               font-weight: bold;
                               color: #4CAF50;
                           }}
                           .content {{
                               margin-top: 15px;
                               font-size: 16px;
                           }}
                           .button {{
                               display: inline-block;
                               margin-top: 20px;
                               padding: 12px 20px;
                               background-color: #4CAF50;
                               color: white;
                               text-decoration: none;
                               border-radius: 5px;
                               font-weight: bold;
                           }}
                           .footer {{
                               margin-top: 30px;
                               font-size: 12px;
                               color: #888;
                           }}
                       </style>
                   </head>
                   <body>
                       <div class="email-container">
                           <div class="title">Verify Your Email, {fullname}!</div>
                           <div class="content">
                               <p>Thank you for registering with <b>Our App</b>.</p>
                               <p>Please confirm your email address by clicking the button below:</p>
                               <a class="button" href="{verification_link}">Verify Email</a>
                               <p>If you did not request this, you can safely ignore this email.</p>
                           </div>
                           <div class="footer">
                               This is an automated message. Do not reply to this email.
                           </div>
                       </div>
                   </body>
               </html>
           """

    class PasswordResetTemplate:
        subject = "Reset your password, {fullname}"
        body = """
               <html>
                   <head>
                       <style>
                           .email-container {{
                               font-family: Arial, sans-serif;
                               background-color: #f9f9f9;
                               padding: 20px;
                               border-radius: 8px;
                               color: #333;
                               max-width: 600px;
                               margin: auto;
                           }}
                           .title {{
                               font-size: 22px;
                               font-weight: bold;
                               color: #f44336;
                           }}
                           .content {{
                               margin-top: 15px;
                               font-size: 16px;
                           }}
                           .button {{
                               display: inline-block;
                               margin-top: 20px;
                               padding: 12px 20px;
                               background-color: #f44336;
                               color: white;
                               text-decoration: none;
                               border-radius: 5px;
                               font-weight: bold;
                           }}
                           .footer {{
                               margin-top: 30px;
                               font-size: 12px;
                               color: #888;
                           }}
                       </style>
                   </head>
                   <body>
                       <div class="email-container">
                           <div class="title">Reset Your Password, {fullname}</div>
                           <div class="content">
                               <p>We received a request to reset your password for your <b>Our App</b> account.</p>
                               <p>Click the button below to reset your password:</p>
                               <a class="button" href="{reset_link}">Reset Password</a>
                               <p>If you didn’t request a password reset, you can safely ignore this email.</p>
                           </div>
                           <div class="footer">
                               This is an automated message. Please do not reply to this email.
                           </div>
                       </div>
                   </body>
               </html>
           """
