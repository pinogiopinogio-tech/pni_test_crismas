# Używamy oficjalnego obrazu PHP z preinstalowanym serwerem Apache
FROM php:8.2-apache

# Instalujemy rozszerzenie CURL, którego używasz w send_data.php do wysyłania danych do Google
RUN apt-get update && apt-get install -y libcurl4-openssl-dev pkg-config libssl-dev     && docker-php-ext-install curl

# Kopiujemy wszystkie Twoje pliki (index, script, data, php) do folderu serwera
COPY . /var/www/html/

# Nadajemy uprawnienia dla serwera Apache
RUN chown -R www-data:www-data /var/www/html

# Apache startuje automatycznie w tym obrazie
