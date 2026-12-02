<?php
/**
 * Plugin Name: Jadual Waktu Sekolah
 * Description: Bina jadual waktu sekolah (Isnin–Jumaat) dengan editor seret-dan-lepas, paparan responsif, halaman senarai dengan carian. Shortcode: [senarai_jadual_waktu] dan [jadual_waktu id="123"].
 * Version: 1.0.0
 * Requires at least: 6.0
 * Requires PHP: 7.4
 * License: GPL-2.0-or-later
 */
if ( ! defined( 'ABSPATH' ) ) { exit; }

define( 'JW_VER', '1.0.0' );
define( 'JW_DIR', plugin_dir_path( __FILE__ ) );
define( 'JW_URL', plugin_dir_url( __FILE__ ) );

require_once JW_DIR . 'includes/data.php';
require_once JW_DIR . 'includes/admin.php';
require_once JW_DIR . 'includes/front.php';

/** Cipta halaman "Jadual Waktu" bila diaktifkan. */
register_activation_hook( __FILE__, function () {
	if ( ! get_page_by_path( 'jadual-waktu' ) ) {
		wp_insert_post( [ 'post_type' => 'page', 'post_status' => 'publish', 'post_title' => 'Jadual Waktu', 'post_name' => 'jadual-waktu', 'post_content' => '[senarai_jadual_waktu]' ] );
	}
} );
