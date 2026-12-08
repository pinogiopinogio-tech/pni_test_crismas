<?php
// send_data.php - Pośrednik (Proxy) dla Rendera

// Pobieramy adres URL z bezpiecznej zmiennej środowiskowej serwera
$google_sheet_url = getenv('GOOGLE_SHEET_URL');

if (!$google_sheet_url) {
    http_response_code(500);
    echo json_encode(["status" => "error", "message" => "Missing GOOGLE_SHEET_URL environment variable"]);
    exit;
}

if ($_SERVER["REQUEST_METHOD"] == "POST") {
    $json = file_get_contents("php://input");
    
    $ch = curl_init($google_sheet_url);
    curl_setopt($ch, CURLOPT_RETURNTRANSFER, true);
    curl_setopt($ch, CURLOPT_POSTFIELDS, $json);
    curl_setopt($ch, CURLOPT_HTTPHEADER, array("Content-Type: application/json"));
    // Google Apps Script często wymaga obsługi przekierowań (redirects)
    curl_setopt($ch, CURLOPT_FOLLOWLOCATION, true); 

    $response = curl_exec($ch);
    $httpCode = curl_getinfo($ch, CURLINFO_HTTP_CODE);
    curl_close($ch);

    if ($httpCode >= 200 && $httpCode < 300) {
        echo json_encode(["status" => "success"]);
    } else {
        http_response_code(500);
        echo json_encode(["status" => "error", "message" => "Failed to send data"]);
    }
} else {
    http_response_code(405);
    echo json_encode(["status" => "method_not_allowed"]);
}
?>
