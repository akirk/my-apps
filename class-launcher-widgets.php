<?php
/**
 * App-provided launcher widgets.
 *
 * @package My_Apps
 */

namespace My_Apps;

defined( 'ABSPATH' ) || exit;

/** Discover and render widgets for the signed-in user. */
class Launcher_Widgets {
	const OPTION = 'my_apps_widgets';

	/**
	 * Collect definitions without loading any widget content.
	 *
	 * @param array $apps Current user's launcher apps.
	 */
	public static function available( $apps ) {
		if ( ! is_user_logged_in() ) {
			return array();
		}

		/**
		 * Register widgets by unique ID. Callbacks return data for the current user.
		 *
		 * @param array $widgets Definitions with app, name, layout and callback.
		 */
		$widgets = apply_filters( 'my_apps_widgets', array() );
		$available = array();
		foreach ( (array) $widgets as $id => $widget ) {
			if ( ! is_string( $id ) || '' === $id || sanitize_key( $id ) !== $id
				|| ! is_array( $widget ) || ! isset( $widget['app'], $widget['name'], $widget['layout'], $widget['callback'] )
				|| ! is_string( $widget['app'] ) || ! isset( $apps[ $widget['app'] ] ) || ! empty( $apps[ $widget['app'] ]['hide'] )
				|| ! is_string( $widget['name'] ) || '' === trim( $widget['name'] )
				|| ! in_array( $widget['layout'], array( 'feature', 'list', 'conversation' ), true )
				|| ! is_callable( $widget['callback'] ) ) {
				continue;
			}
			$available[ $id ] = $widget;
		}
		return $available;
	}

	/**
	 * Render the picker and its selected cards, including after an app is restored.
	 *
	 * @param array $apps Current user's launcher apps.
	 */
	public static function render_area( $apps ) {
		$widgets = self::available( $apps );
		if ( $widgets ) {
			$selected_widgets = self::selected();
			$ordered_widgets = array_intersect_key( array_flip( $selected_widgets ), $widgets );
			$ordered_widgets = array_replace( $ordered_widgets, $widgets );
			include __DIR__ . '/templates/widgets.php';
		}
	}

	public static function selected() {
		$ids = get_user_option( self::OPTION );
		return is_array( $ids ) ? $ids : array();
	}

	/** Reorder the cards on screen, leaving hidden and empty widgets in their slots. */
	public static function ajax_order() {
		check_ajax_referer( 'my_apps_launcher', 'nonce' );
		$order = isset( $_POST['order'] ) && is_array( $_POST['order'] )
			? array_map( 'sanitize_key', wp_unslash( $_POST['order'] ) )
			: array();
		$ids = self::selected();
		$moving = array_intersect( $ids, $order );
		if ( ! $order || count( $moving ) !== count( $order ) || count( array_unique( $order ) ) !== count( $order ) ) {
			wp_send_json_error();
		}

		$updated = array_replace( $ids, array_combine( array_keys( $moving ), $order ) );
		if ( $updated !== $ids && ! update_user_option( get_current_user_id(), self::OPTION, $updated ) ) {
			wp_send_json_error();
		}
		wp_send_json_success();
	}

	/** Update just one choice, preserving preferences for hidden or inactive apps. */
	public static function ajax_toggle() {
		check_ajax_referer( 'my_apps_launcher', 'nonce' );
		$id = isset( $_POST['widget'] ) && is_string( $_POST['widget'] ) ? sanitize_key( wp_unslash( $_POST['widget'] ) ) : '';
		$enabled = isset( $_POST['enabled'] ) ? sanitize_key( wp_unslash( $_POST['enabled'] ) ) : '';
		$widgets = self::available( My_Apps::get_apps() );
		if ( ! isset( $widgets[ $id ] ) || ! in_array( $enabled, array( '0', '1' ), true ) ) {
			wp_send_json_error();
		}

		$ids = self::selected();
		$updated = '1' === $enabled ? array_unique( array_merge( $ids, array( $id ) ) ) : array_diff( $ids, array( $id ) );
		$updated = array_values( $updated );
		if ( $updated !== $ids && ! update_user_option( get_current_user_id(), self::OPTION, $updated ) ) {
			wp_send_json_error();
		}

		ob_start();
		if ( '1' === $enabled ) {
			self::render( $widgets[ $id ] );
		}
		wp_send_json_success( ob_get_clean() );
	}

	/**
	 * Render an enabled widget. An empty result has no footprint on the launcher.
	 *
	 * @param array $widget Validated definition.
	 */
	public static function render( $widget ) {
		// Only the returned fields belong in the card, even if an app prints markup.
		ob_start();
		try {
			$data = call_user_func( $widget['callback'] );
		} catch ( \Throwable $error ) {
			return;
		} finally {
			ob_end_clean();
		}
		if ( ! is_array( $data ) ) {
			return;
		}

		$items = array();
		foreach ( (array) ( $data['items'] ?? array() ) as $item ) {
			if ( is_array( $item ) && is_string( $item['title'] ?? null ) && '' !== trim( $item['title'] )
				&& is_string( $item['url'] ?? null ) && esc_url( $item['url'] ) ) {
				$items[] = $item;
			}
			if ( count( $items ) >= 3 ) {
				break;
			}
		}
		foreach ( array( 'title', 'url', 'image', 'text', 'question', 'answer' ) as $field ) {
			$data[ $field ] = is_string( $data[ $field ] ?? null ) ? trim( $data[ $field ] ) : '';
		}
		if ( 'list' === $widget['layout'] ? ! $items : ( '' === $data['title'] || ! esc_url( $data['url'] ) ) ) {
			return;
		}
		include __DIR__ . '/templates/widget.php';
	}
}
