<?php
if ( ! defined( 'ABSPATH' ) ) { exit; }

add_action( 'init', function () {
	register_post_type( 'sk_jadual', [
		'labels' => [
			'name' => 'Jadual Waktu', 'singular_name' => 'Jadual Waktu', 'menu_name' => 'Jadual Waktu',
			'add_new' => 'Tambah Jadual', 'add_new_item' => 'Tambah Jadual Waktu', 'edit_item' => 'Sunting Jadual Waktu',
			'all_items' => 'Semua Jadual', 'search_items' => 'Cari Jadual', 'not_found' => 'Tiada jadual waktu.',
		],
		'public' => false, 'show_ui' => true, 'show_in_menu' => true, 'menu_icon' => 'dashicons-schedule', 'menu_position' => 30,
		'supports' => [ 'title' ], 'show_in_rest' => false, 'capability_type' => 'post',
	] );
} );

add_action( 'add_meta_boxes_sk_jadual', function () {
	add_meta_box( 'jw_text', 'Teks di atas & di bawah jadual', 'jw_box_text', 'sk_jadual', 'normal', 'high' );
	add_meta_box( 'jw_grid', 'Editor Jadual', 'jw_box_grid', 'sk_jadual', 'normal', 'high' );
	add_meta_box( 'jw_short', 'Shortcode', 'jw_box_short', 'sk_jadual', 'side', 'default' );
} );

function jw_box_text( $post ) {
	wp_nonce_field( 'jw_save', 'jw_nonce' );
	?>
	<p><label><strong>Sub-tajuk</strong> <span class="description">(pilihan, satu baris di bawah tajuk – cth. "Guru kelas: Joseph Chung")</span><br>
		<input type="text" name="jw_sub" style="width:100%" value="<?php echo esc_attr( get_post_meta( $post->ID, '_jw_sub', true ) ); ?>"></label></p>
	<p><label><strong>Teks di bawah jadual</strong> <span class="description">(pilihan – cth. catatan, tarikh dijana)</span><br>
		<textarea name="jw_foot" rows="2" style="width:100%"><?php echo esc_textarea( get_post_meta( $post->ID, '_jw_foot', true ) ); ?></textarea></label></p>
	<p class="description">Tajuk jadual = medan "Add title" di atas (paparan satu baris di atas jadual).</p>
	<?php
}

function jw_box_grid( $post ) {
	echo '<input type="hidden" name="jw_data" id="jw-data" value="' . esc_attr( wp_json_encode( jw_get_data( $post->ID ) ) ) . '">';
	echo '<div id="jw-app" class="jwa"><noscript>JavaScript diperlukan untuk editor jadual.</noscript></div>';
}

function jw_box_short( $post ) {
	if ( 'auto-draft' === $post->post_status ) { echo '<p class="description">Simpan jadual dahulu untuk dapatkan shortcode.</p>'; return; }
	echo '<p><input type="text" readonly style="width:100%" onclick="this.select()" value="' . esc_attr( '[jadual_waktu id="' . $post->ID . '"]' ) . '"></p>';
	echo '<p class="description">Letak dalam mana-mana halaman untuk paparkan jadual ini. Senarai semua jadual: <code>[senarai_jadual_waktu]</code></p>';
}

add_action( 'save_post_sk_jadual', function ( $id ) {
	if ( ! isset( $_POST['jw_nonce'] ) || ! wp_verify_nonce( sanitize_text_field( wp_unslash( $_POST['jw_nonce'] ) ), 'jw_save' ) ) { return; }
	if ( ( defined( 'DOING_AUTOSAVE' ) && DOING_AUTOSAVE ) || ! current_user_can( 'edit_post', $id ) ) { return; }
	update_post_meta( $id, '_jw_sub', isset( $_POST['jw_sub'] ) ? sanitize_text_field( wp_unslash( $_POST['jw_sub'] ) ) : '' );
	update_post_meta( $id, '_jw_foot', isset( $_POST['jw_foot'] ) ? sanitize_textarea_field( wp_unslash( $_POST['jw_foot'] ) ) : '' );
	if ( isset( $_POST['jw_data'] ) ) {
		$arr = json_decode( wp_unslash( $_POST['jw_data'] ), true ); // phpcs:ignore WordPress.Security.ValidatedSanitizedInput
		if ( is_array( $arr ) ) { update_post_meta( $id, '_jw_data', wp_slash( wp_json_encode( jw_clean_data( $arr ) ) ) ); }
	}
} );

add_action( 'admin_enqueue_scripts', function () {
	$s = get_current_screen();
	if ( ! $s || 'sk_jadual' !== $s->post_type || 'post' !== $s->base ) { return; }
	wp_enqueue_style( 'jw-admin', JW_URL . 'assets/admin.css', [], JW_VER );
	wp_enqueue_script( 'jw-admin', JW_URL . 'assets/admin.js', [], JW_VER, true );
} );

add_filter( 'manage_sk_jadual_posts_columns', function ( $c ) { $c['jw_sub'] = 'Sub-tajuk'; $c['jw_sc'] = 'Shortcode'; return $c; } );
add_action( 'manage_sk_jadual_posts_custom_column', function ( $col, $id ) {
	if ( 'jw_sub' === $col ) { echo esc_html( get_post_meta( $id, '_jw_sub', true ) ); }
	if ( 'jw_sc' === $col ) { echo '<code>[jadual_waktu id="' . (int) $id . '"]</code>'; }
}, 10, 2 );
