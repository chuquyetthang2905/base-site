FROM php:8.5-fpm-alpine AS base

ARG USER_ID=1000
ARG GROUP_ID=1000

RUN apk add --no-cache \
  git \
  unzip \
  libzip-dev \
  icu-dev

RUN docker-php-ext-install pdo_mysql bcmath pcntl zip intl

RUN apk add --no-cache --virtual .build-deps $PHPIZE_DEPS \
  && pecl install redis \
  && docker-php-ext-enable redis \
  && apk del .build-deps

COPY --from=composer:2 /usr/bin/composer /usr/bin/composer

RUN addgroup -g ${GROUP_ID} app \
  && adduser -D -u ${USER_ID} -G app app

WORKDIR /var/www/html

USER app
