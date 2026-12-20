FROM php:8.5-fpm-alpine AS base

ARG USER_ID=1000
ARG GROUP_ID=1000

RUN apk add --no-cache \
  libzip-dev \
  icu-dev

RUN docker-php-ext-install pdo_mysql bcmath pcntl zip intl

RUN apk add --no-cache --virtual .build-deps $PHPIZE_DEPS \
  && pecl install redis \
  && docker-php-ext-enable redis \
  && apk del .build-deps

RUN addgroup -g ${GROUP_ID} app \
  && adduser -D -u ${USER_ID} -G app app

WORKDIR /var/www/html


# Development: code is mounted from the host, so Composer and Git stay available.
FROM base AS dev

RUN apk add --no-cache git unzip
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

USER app


# Production: code and production-only dependencies are baked into the image.
FROM base AS prod

ENV COMPOSER_ALLOW_SUPERUSER=1

RUN apk add --no-cache unzip
COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

# Dependencies first, so this layer is cached until composer.lock changes.
COPY composer.json composer.lock ./
RUN composer install --no-dev --no-scripts --no-autoloader --prefer-dist --no-interaction

COPY . .
RUN composer dump-autoload --optimize --no-dev --no-interaction \
  && php artisan package:discover --ansi \
  && rm /usr/bin/composer \
  && chown -R app:app storage bootstrap/cache

USER app
