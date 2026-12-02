<?php
if ( ! defined( 'ABSPATH' ) ) { exit; }

function jw_enqueue() {
	wp_enqueue_style( 'jw', JW_URL . 'assets/front.css', [], JW_VER );
	wp_enqueue_script( 'jw', JW_URL . 'assets/front.js', [], JW_VER, [ 'in_footer' => true, 'strategy' => 'defer' ] );
}

/** Julat masa daripada lajur c hingga c+w-1, cth. "13:30 - 14:30". */
function jw_range( $cols, $c, $w ) {
	$first = isset( $cols[ $c ]['t'] ) ? $cols[ $c ]['t'] : '';
	$last  = isset( $cols[ $c + $w - 1 ]['t'] ) ? $cols[ $c + $w - 1 ]['t'] : '';
	if ( $w < 2 ) { return $first; }
	$a = preg_split( '/\s*[-–—]\s*/', $first );
	$b = preg_split( '/\s*[-–—]\s*/', $last );
	return ( count( $a ) >= 2 && count( $b ) >= 2 ) ? trim( $a[0] ) . ' - ' . trim( $b[1] ) : $first;
}

function jw_render_table( $id ) {
	$p = get_post( $id );
	if ( ! $p || 'sk_jadual' !== $p->post_type || ( 'publish' !== $p->post_status && ! current_user_can( 'edit_post', $id ) ) ) {
		return '<p class="jw-none">Jadual waktu tidak dijumpai.</p>';
	}
	jw_enqueue();
	$d    = jw_get_data( $id );
	$cols = $d['cols'];
	$n    = count( $cols );
	$days = jw_days();
	$sub  = get_post_meta( $id, '_jw_sub', true );
	$foot = get_post_meta( $id, '_jw_foot', true );
	$st   = [];
	foreach ( $d['cells'] as $di => $list ) { foreach ( $list as $ce ) { $st[ $di ][ $ce['c'] ] = $ce; } }

	ob_start();
	?>
	<div class="jw" id="jw-<?php echo (int) $id; ?>" data-view="">
		<div class="jw-head">
			<h2 class="jw-title"><?php echo esc_html( get_the_title( $p ) ); ?></h2>
			<?php if ( $sub ) : ?><p class="jw-sub"><?php echo esc_html( $sub ); ?></p><?php endif; ?>
		</div>
		<div class="jw-tools" role="group" aria-label="Paparan">
			<button type="button" data-jw-view="table">Jadual</button>
			<button type="button" data-jw-view="list">Senarai</button>
			<button type="button" data-jw-print>Cetak</button>
			<button type="button" data-jw-png>Muat turun PNG</button>
			<button type="button" data-jw-pdf>Muat turun PDF</button>
		</div>

		<div class="jw-scroll" tabindex="0">
			<table class="jw-table">
				<colgroup><col class="jw-c-day"><?php foreach ( $cols as $c ) { echo '<col class="' . ( $c['b'] ? 'jw-c-break' : 'jw-c-p' ) . '">'; } ?></colgroup>
				<thead><tr><th class="jw-corner"><span class="screen-reader-text">Hari</span></th>
				<?php foreach ( $cols as $c ) : ?>
					<th scope="col" class="jw-col<?php echo $c['b'] ? ' jw-col--break' : ''; ?>"><strong><?php echo esc_html( $c['l'] ); ?></strong><small><?php echo esc_html( $c['t'] ); ?></small></th>
				<?php endforeach; ?>
				</tr></thead>
				<tbody>
				<?php foreach ( $days as $di => $dn ) : ?>
					<tr class="jw-row" data-day="<?php echo (int) ( $di + 1 ); ?>">
						<th scope="row" class="jw-day"><abbr title="<?php echo esc_attr( $dn[1] ); ?>"><?php echo esc_html( $dn[0] ); ?></abbr></th>
						<?php
						for ( $i = 0; $i < $n; $i++ ) {
							if ( $cols[ $i ]['b'] ) {
								if ( 0 === $di ) { echo '<td class="jw-break" rowspan="5"><span>' . esc_html( $cols[ $i ]['l'] ? $cols[ $i ]['l'] : 'REHAT' ) . '</span></td>'; }
								continue;
							}
							if ( isset( $st[ $di ][ $i ] ) ) {
								$ce    = $st[ $di ][ $i ];
								$style = $ce['k'] ? ' style="background:' . esc_attr( $ce['k'] ) . ';color:' . esc_attr( jw_text_color( $ce['k'] ) ) . '"' : '';
								echo '<td class="jw-cell" colspan="' . (int) $ce['w'] . '"' . $style . '>'; // phpcs:ignore WordPress.Security.EscapeOutput
								if ( $ce['m'] ) { echo '<span class="jw-m">' . esc_html( $ce['m'] ) . '</span>'; }
								echo '<span class="jw-line"><strong class="jw-s">' . esc_html( $ce['s'] ) . '</strong>' . ( $ce['x'] ? '<em class="jw-x">' . esc_html( $ce['x'] ) . '</em>' : '' ) . '</span>';
								if ( $ce['g'] ) { echo '<span class="jw-g">' . esc_html( $ce['g'] ) . '</span>'; }
								echo '</td>';
								$i += $ce['w'] - 1;
								continue;
							}
							echo '<td class="jw-blank"></td>';
						}
						?>
					</tr>
				<?php endforeach; ?>
				</tbody>
			</table>
		</div>

		<div class="jw-days">
			<?php foreach ( $days as $di => $dn ) : ?>
				<section class="jw-daycard" data-day="<?php echo (int) ( $di + 1 ); ?>">
					<h3><?php echo esc_html( $dn[1] ); ?></h3>
					<ul>
					<?php
					$any = false;
					for ( $i = 0; $i < $n; $i++ ) {
						if ( $cols[ $i ]['b'] ) {
							echo '<li class="jw-li jw-li--break"><span class="jw-li__t">' . esc_html( $cols[ $i ]['t'] ) . '</span><span class="jw-li__s">' . esc_html( $cols[ $i ]['l'] ? $cols[ $i ]['l'] : 'REHAT' ) . '</span></li>';
							continue;
						}
						if ( isset( $st[ $di ][ $i ] ) ) {
							$ce  = $st[ $di ][ $i ];
							$any = true;
							$tm  = $ce['m'] ? $ce['m'] : jw_range( $cols, $i, $ce['w'] );
							$sty = $ce['k'] ? ' style="border-left-color:' . esc_attr( $ce['k'] ) . '"' : '';
							echo '<li class="jw-li"' . $sty . '><span class="jw-li__t">' . esc_html( $tm ) . '</span><span class="jw-li__s">' . esc_html( $ce['s'] ) . ( $ce['x'] ? ' <em>' . esc_html( $ce['x'] ) . '</em>' : '' ) . '</span>' . ( $ce['g'] ? '<span class="jw-li__g">' . esc_html( $ce['g'] ) . '</span>' : '' ) . '</li>'; // phpcs:ignore WordPress.Security.EscapeOutput
							$i += $ce['w'] - 1;
						}
					}
					if ( ! $any ) { echo '<li class="jw-li jw-li--none">Tiada maklumat.</li>'; }
					?>
					</ul>
				</section>
			<?php endforeach; ?>
		</div>

		<?php if ( $foot ) : ?><p class="jw-foot"><?php echo nl2br( esc_html( $foot ) ); // phpcs:ignore WordPress.Security.EscapeOutput ?></p><?php endif; ?>
	</div>
	<?php
	return ob_get_clean();
}

add_shortcode( 'jadual_waktu', function ( $atts ) {
	$a = shortcode_atts( [ 'id' => 0 ], $atts, 'jadual_waktu' );
	return (int) $a['id'] ? jw_render_table( (int) $a['id'] ) : '<p class="jw-none">Sila nyatakan id jadual: [jadual_waktu id="123"]</p>';
} );

add_shortcode( 'senarai_jadual_waktu', function ( $atts ) {
	$a    = shortcode_atts( [ 'per_page' => 12 ], $atts, 'senarai_jadual_waktu' );
	$url  = get_permalink();
	jw_enqueue();
	// phpcs:disable WordPress.Security.NonceVerification
	$sel = isset( $_GET['jadual'] ) ? absint( $_GET['jadual'] ) : 0;
	if ( $sel ) { return '<p class="jw-back"><a href="' . esc_url( $url ) . '">‹ Semua jadual waktu</a></p>' . jw_render_table( $sel ); } // phpcs:ignore WordPress.Security.EscapeOutput
	$s     = isset( $_GET['cari'] ) ? sanitize_text_field( wp_unslash( $_GET['cari'] ) ) : '';
	$paged = isset( $_GET['hal'] ) ? max( 1, absint( $_GET['hal'] ) ) : 1;
	// phpcs:enable
	$q = new WP_Query( [ 'post_type' => 'sk_jadual', 'post_status' => 'publish', 'posts_per_page' => max( 1, (int) $a['per_page'] ), 'paged' => $paged, 'orderby' => 'title', 'order' => 'ASC', 's' => $s ] );

	ob_start();
	echo '<form class="jw-search" method="get" action="' . esc_url( $url ) . '" role="search">';
	if ( ! get_option( 'permalink_structure' ) && get_the_ID() ) { echo '<input type="hidden" name="page_id" value="' . (int) get_the_ID() . '">'; }
	echo '<label class="screen-reader-text" for="jw-cari">Cari jadual waktu</label><input type="search" id="jw-cari" name="cari" value="' . esc_attr( $s ) . '" placeholder="Cari tajuk jadual waktu…"><button type="submit" class="jw-btn">Cari</button>';
	if ( $s ) { echo '<a class="jw-reset" href="' . esc_url( $url ) . '">Set semula</a>'; }
	echo '</form>';
	if ( $s ) { echo '<p class="jw-count">' . (int) $q->found_posts . ' jadual dijumpai untuk “' . esc_html( $s ) . '”.</p>'; }

	if ( $q->have_posts() ) {
		echo '<ul class="jw-list">';
		foreach ( $q->posts as $p ) {
			$sub = get_post_meta( $p->ID, '_jw_sub', true );
			echo '<li><a class="jw-card" href="' . esc_url( add_query_arg( 'jadual', $p->ID, $url ) ) . '"><span class="jw-card__t">' . esc_html( get_the_title( $p ) ) . '</span>' . ( $sub ? '<span class="jw-card__s">' . esc_html( $sub ) . '</span>' : '' ) . '<span class="jw-card__go">Lihat jadual ›</span></a></li>'; // phpcs:ignore WordPress.Security.EscapeOutput
		}
		echo '</ul>';
		if ( $q->max_num_pages > 1 ) {
			$big = 999999999;
			echo '<nav class="jw-pager" aria-label="Halaman">' . paginate_links( [ // phpcs:ignore WordPress.Security.EscapeOutput
				'base' => str_replace( $big, '%#%', esc_url( add_query_arg( 'hal', $big ) ) ), 'format' => '', 'current' => $paged, 'total' => $q->max_num_pages,
				'prev_text' => '‹ Sebelumnya', 'next_text' => 'Seterusnya ›',
			] ) . '</nav>';
		}
	} else {
		echo '<p class="jw-none">Tiada jadual waktu dijumpai.</p>';
	}
	wp_reset_postdata();
	return ob_get_clean();
} );
