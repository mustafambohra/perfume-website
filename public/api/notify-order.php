<?php
header("Access-Control-Allow-Origin: *");
header("Access-Control-Allow-Methods: POST, OPTIONS");
header("Access-Control-Allow-Headers: Content-Type");
header("Content-Type: application/json; charset=UTF-8");

if ($_SERVER['REQUEST_METHOD'] === 'OPTIONS') {
    http_response_code(200);
    exit();
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    http_response_code(405);
    echo json_encode(["error" => "Method not allowed"]);
    exit();
}

$rawInput = file_get_contents('php://input');
$orderData = json_decode($rawInput, true);

if (!$orderData) {
    http_response_code(400);
    echo json_encode(["error" => "Invalid JSON payload"]);
    exit();
}

$recipientEmail = 'almubarakaorders@gmail.com';
$smtpUser = 'almubarakaorders@gmail.com';
$smtpPass = 'wbdl rvpa fzsh wcmd'; // App Password for almubarakaorders@gmail.com

$orderId = isset($orderData['orderId']) ? htmlspecialchars($orderData['orderId']) : 'N/A';
$shipping = isset($orderData['shippingDetails']) ? $orderData['shippingDetails'] : [];
$firstName = htmlspecialchars($shipping['firstName'] ?? '');
$lastName = htmlspecialchars($shipping['lastName'] ?? '');
$customerEmail = htmlspecialchars($shipping['email'] ?? '');
$phone = htmlspecialchars($shipping['phone'] ?? '');
$address = htmlspecialchars($shipping['address'] ?? '');
$city = htmlspecialchars($shipping['city'] ?? '');
$state = htmlspecialchars($shipping['state'] ?? ($shipping['emirate'] ?? ''));
$zip = htmlspecialchars($shipping['zip'] ?? '');
$paymentMethod = htmlspecialchars($orderData['paymentMethod'] ?? 'Cash on Delivery');
$total = floatval($orderData['total'] ?? 0);
$items = isset($orderData['items']) && is_array($orderData['items']) ? $orderData['items'] : [];

$subtotal = $total - ($total >= 150 ? 0 : 25);
$shippingText = ($total >= 150) ? 'Complimentary' : 'AED 25';
$shippingColor = ($total >= 150) ? '#7C0A02' : '#1a1a1a';
$currentDate = date('j F Y');
$currentYear = date('Y');

// Build item rows HTML
$itemsHtml = '';
foreach ($items as $item) {
    $name = htmlspecialchars($item['name'] ?? 'Perfume');
    $image = htmlspecialchars($item['image'] ?? '');
    $variant = htmlspecialchars(($item['selectedVariant']['type'] ?? '') . ' · ' . ($item['selectedVariant']['size'] ?? ''));
    $quantity = intval($item['quantity'] ?? 1);
    $price = floatval(($item['selectedVariant']['price'] ?? 0) * $quantity);

    $itemsHtml .= <<<HTML
      <tr>
        <td class="item-td" style="width: 80px;">
          <img src="{$image}" alt="{$name}" class="item-img" />
        </td>
        <td class="item-td">
          <p class="item-name">{$name}</p>
          <p class="item-variant">{$variant}</p>
          <p class="item-variant">Quantity: {$quantity}</p>
        </td>
        <td class="item-td item-price">
          AED {$price}
        </td>
      </tr>
HTML;
}

$subject = "New Order Received - #" . $orderId;

$message = <<<HTML
<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8">
  <title>Order Confirmation</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, Helvetica, Arial, sans-serif; background-color: #faf9f6; margin: 0; padding: 40px 20px; color: #1a1a1a; }
    .container { max-width: 600px; margin: 0 auto; background: #ffffff; border: 1px solid #e5e5e5; border-radius: 4px; overflow: hidden; }
    .header { padding: 40px 30px; text-align: center; border-bottom: 1px solid #f0f0f0; background: #ffffff; }
    .header h1 { margin: 0; font-size: 24px; font-weight: 300; letter-spacing: 0.2em; text-transform: uppercase; color: #000000; font-family: 'Times New Roman', Times, serif; }
    .content { padding: 40px 30px; }
    .order-meta { margin-bottom: 30px; border-bottom: 1px solid #f0f0f0; padding-bottom: 20px; text-align: right; }
    .order-meta p { margin: 0; font-size: 11px; text-transform: uppercase; letter-spacing: 0.1em; color: #666; }
    .item-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
    .item-td { padding: 15px 0; border-bottom: 1px solid #f5f5f5; vertical-align: middle; }
    .item-img { width: 60px; height: 60px; object-fit: cover; border-radius: 2px; background: #f9f9f9; display: block; }
    .item-name { font-size: 14px; font-weight: 500; margin: 0 0 4px 0; color: #000; text-transform: uppercase; letter-spacing: 0.05em; font-family: 'Times New Roman', Times, serif; }
    .item-variant { font-size: 11px; color: #888; margin: 0; text-transform: uppercase; letter-spacing: 0.05em; }
    .item-price { text-align: right; font-size: 13px; font-weight: 500; }
    .summary-table { width: 100%; border-collapse: collapse; margin-bottom: 30px; }
    .summary-td { padding: 8px 0; font-size: 13px; }
    .summary-label { color: #666; }
    .summary-value { text-align: right; font-weight: bold; }
    .summary-total-row { border-top: 1px solid #eee; }
    .summary-total-td { padding-top: 20px; margin-top: 15px; font-size: 20px; font-weight: bold; color: #7C0A02; font-family: 'Georgia', serif; }
    .shipping { margin-top: 40px; }
    .shipping h3 { font-size: 12px; text-transform: uppercase; letter-spacing: 0.1em; color: #999; margin-bottom: 15px; }
    .address-p { font-size: 13px; line-height: 1.6; color: #444; margin: 0; }
    .footer { padding: 26px 30px; text-align: center; font-size: 11px; letter-spacing: 0.15em; text-transform: uppercase; color: #ffffff; background-color: #7C0A02; }
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>Al Mubaraka</h1>
    </div>
    <div class="content">
      <div class="order-meta">
        <p>{$currentDate}</p>
      </div>

      <table class="item-table">
        {$itemsHtml}
      </table>

      <table class="summary-table">
        <tr>
          <td class="summary-td summary-label">Selection Subtotal</td>
          <td class="summary-td summary-value">AED {$subtotal}</td>
        </tr>
        <tr>
          <td class="summary-td summary-label">Shipping &amp; Delivery</td>
          <td class="summary-td summary-value" style="color: {$shippingColor};">
            {$shippingText}
          </td>
        </tr>
        <tr class="summary-total-row">
          <td class="summary-td summary-total-td" style="text-transform: uppercase; letter-spacing: 0.1em;">Final Total</td>
          <td class="summary-td summary-total-td summary-value" style="font-size: 24px;">AED {$total}</td>
        </tr>
      </table>

      <div class="shipping">
        <h3>Delivery Destination</h3>
        <p class="address-p">
          <strong>{$firstName} {$lastName}</strong><br>
          {$address}<br>
          {$city}, {$state} {$zip}<br>
          Phone: {$phone}<br>
          Email: {$customerEmail}
        </p>
        <p style="margin-top: 20px; font-size: 11px; color: #7C0A02; font-weight: bold; text-transform: uppercase;">
          Payment Method: {$paymentMethod}
        </p>
      </div>
    </div>
    <div class="footer">
      &copy; {$currentYear} Al Mubaraka Maison de Parfum. All rights reserved.
    </div>
  </div>
</body>
</html>
HTML;

/**
 * Direct Socket SMTP sender for Gmail SSL/TLS (port 465)
 */
function sendSmtpMail($host, $port, $username, $password, $from, $to, $subject, $htmlMessage) {
    $cleanPass = str_replace(' ', '', $password);
    $socket = @fsockopen("ssl://{$host}", $port, $errno, $errstr, 15);
    if (!$socket) {
        return false;
    }

    $read = function() use ($socket) {
        $response = "";
        while ($line = fgets($socket, 512)) {
            $response .= $line;
            if (substr($line, 3, 1) === ' ') break;
        }
        return $response;
    };

    $send = function($cmd) use ($socket, $read) {
        fputs($socket, $cmd . "\r\n");
        return $read();
    };

    $read(); // greeting

    $send("EHLO " . ($_SERVER['SERVER_NAME'] ?? 'localhost'));
    $authRes = $send("AUTH LOGIN");
    if (strpos($authRes, '334') === false) {
        fclose($socket);
        return false;
    }

    $send(base64_encode($username));
    $passRes = $send(base64_encode($cleanPass));
    if (strpos($passRes, '235') === false) {
        fclose($socket);
        return false;
    }

    $send("MAIL FROM: <{$username}>");
    $send("RCPT TO: <{$to}>");
    $dataRes = $send("DATA");
    if (strpos($dataRes, '354') === false) {
        fclose($socket);
        return false;
    }

    $headers = [
        "MIME-Version: 1.0",
        "Content-Type: text/html; charset=UTF-8",
        "From: Al Mubaraka Orders <{$username}>",
        "To: <{$to}>",
        "Subject: {$subject}",
        "Date: " . date('r'),
    ];

    $payload = implode("\r\n", $headers) . "\r\n\r\n" . $htmlMessage . "\r\n.\r\n";
    fputs($socket, $payload);
    $res = $read();

    $send("QUIT");
    fclose($socket);

    return strpos($res, '250') !== false;
}

// 1. Try Direct SMTP with Gmail credentials
$sent = sendSmtpMail('smtp.gmail.com', 465, $smtpUser, $smtpPass, $recipientEmail, $recipientEmail, $subject, $message);

// 2. If SMTP socket blocked or failed, fallback to native mail()
if (!$sent) {
    $headers = [];
    $headers[] = 'MIME-Version: 1.0';
    $headers[] = 'Content-type: text/html; charset=UTF-8';
    $headers[] = 'From: Al Mubaraka Orders <' . $recipientEmail . '>';
    $headers[] = 'Reply-To: ' . ($customerEmail ?: $recipientEmail);
    $headers[] = 'X-Mailer: PHP/' . phpversion();

    $sent = @mail($recipientEmail, $subject, $message, implode("\r\n", $headers));
    if (!$sent) {
        $sent = @mail($recipientEmail, $subject, $message, implode("\r\n", $headers), "-f " . $recipientEmail);
    }
}

if ($sent) {
    echo json_encode(["status" => "ok", "message" => "Email sent successfully"]);
} else {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Server mail delivery failed"]);
}
