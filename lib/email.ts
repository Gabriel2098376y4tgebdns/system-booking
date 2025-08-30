// Email service for sending invitations
// Using Resend as the email provider

interface InviteEmailParams {
  to: string;
  clinicName: string;
  role: 'admin' | 'funcionario';
  inviteLink: string;
  expiresInHours: number;
  inviterName?: string;
}

const ROLE_LABELS = {
  admin: 'Administrador',
  funcionario: 'Funcionário'
};

const ROLE_DESCRIPTIONS = {
  admin: 'Gerencia a clínica inteira: serviços, médicos, unidades, membros e visão completa da agenda.',
  funcionario: 'Acessa a própria agenda e configura sua conta. Não altera serviços nem configurações da clínica.'
};

export async function sendInviteEmail(params: InviteEmailParams): Promise<boolean> {
  try {
    const { to, clinicName, role, inviteLink, expiresInHours, inviterName } = params;
    
    // For development/mock purposes, just log the email
    if (process.env.NODE_ENV === 'development' || !process.env.RESEND_API_KEY) {
      console.log('📧 [MOCK EMAIL] Invitation sent to:', to);
      console.log('📧 Subject:', `Convite para acessar o Dr.Agenda da ${clinicName}`);
      console.log('📧 Role:', ROLE_LABELS[role]);
      console.log('📧 Link:', inviteLink);
      console.log('📧 Expires in:', expiresInHours, 'hours');
      return true;
    }

    // In production, use Resend API
    const response = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${process.env.RESEND_API_KEY}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        from: 'Dr.Agenda <noreply@dr-agenda.com>',
        to: [to],
        subject: `Convite para acessar o Dr.Agenda da ${clinicName}`,
        html: generateInviteEmailHTML(params),
      }),
    });

    if (!response.ok) {
      console.error('Failed to send email:', await response.text());
      return false;
    }

    return true;
  } catch (error) {
    console.error('Error sending invite email:', error);
    return false;
  }
}

function generateInviteEmailHTML(params: InviteEmailParams): string {
  const { clinicName, role, inviteLink, expiresInHours, inviterName } = params;
  
  return `
    <!DOCTYPE html>
    <html>
    <head>
      <meta charset="utf-8">
      <meta name="viewport" content="width=device-width, initial-scale=1.0">
      <title>Convite Dr.Agenda</title>
      <style>
        body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; margin: 0; padding: 20px; background-color: #f8fafc; }
        .container { max-width: 600px; margin: 0 auto; background: white; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 6px rgba(0,0,0,0.1); }
        .header { background: linear-gradient(135deg, #0d9488, #14b8a6); color: white; padding: 32px 24px; text-align: center; }
        .content { padding: 32px 24px; }
        .button { display: inline-block; background: #0d9488; color: white; padding: 12px 24px; text-decoration: none; border-radius: 6px; font-weight: 600; margin: 16px 0; }
        .button:hover { background: #0f766e; }
        .role-badge { background: #ecfdf5; color: #047857; padding: 4px 12px; border-radius: 20px; font-size: 14px; font-weight: 500; }
        .footer { background: #f8fafc; padding: 24px; text-align: center; color: #64748b; font-size: 14px; }
      </style>
    </head>
    <body>
      <div class="container">
        <div class="header">
          <h1 style="margin: 0; font-size: 24px;">Dr.Agenda</h1>
          <p style="margin: 8px 0 0 0; opacity: 0.9;">Convite para acessar a clínica</p>
        </div>
        
        <div class="content">
          <h2 style="color: #1f2937; margin-bottom: 16px;">Você foi convidado!</h2>
          
          <p style="color: #4b5563; line-height: 1.6;">
            ${inviterName ? `${inviterName} convidou` : 'Você foi convidado'} você para acessar o sistema Dr.Agenda da <strong>${clinicName}</strong>.
          </p>
          
          <div style="margin: 24px 0;">
            <p style="margin-bottom: 8px; color: #374151;">Seu papel será:</p>
            <span class="role-badge">${ROLE_LABELS[role]}</span>
            <p style="margin-top: 8px; color: #6b7280; font-size: 14px;">
              ${ROLE_DESCRIPTIONS[role]}
            </p>
          </div>
          
          <div style="text-align: center; margin: 32px 0;">
            <a href="${inviteLink}" class="button">Aceitar Convite</a>
          </div>
          
          <div style="background: #fef3c7; border: 1px solid #fbbf24; border-radius: 6px; padding: 16px; margin: 24px 0;">
            <p style="margin: 0; color: #92400e; font-size: 14px;">
              ⏰ <strong>Importante:</strong> Este convite expira em ${expiresInHours} horas. 
              Clique no botão acima para aceitar antes do prazo.
            </p>
          </div>
          
          <p style="color: #6b7280; font-size: 14px; line-height: 1.5;">
            Se você não conseguir clicar no botão, copie e cole este link no seu navegador:<br>
            <a href="${inviteLink}" style="color: #0d9488; word-break: break-all;">${inviteLink}</a>
          </p>
        </div>
        
        <div class="footer">
          <p style="margin: 0;">
            Este é um email automático do Dr.Agenda.<br>
            Se você não esperava este convite, pode ignorar este email.
          </p>
        </div>
      </div>
    </body>
    </html>
  `;
}
