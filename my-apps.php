<?php
/**
 * Plugin Name: My Apps
 * Plugin URI: https://github.com/akirk/my-apps
 * Version: 2.2.0+6b5b4ac725a6
 * Author: Alex Kirk
 * Author URI: https://alex.kirk.at/
 * Requires at least: 5.9
 * Requires PHP: 7.2
 * Description: WordPress apps launcher
 *
 * License: GPL2
 * Text Domain: my-apps
 * Domain Path: /languages
 *
 * @package My_Apps
 */

namespace My_Apps;

defined( 'ABSPATH' ) || exit;

define( 'MY_APPS_VERSION', '2.2.0+6b5b4ac725a6' );

require_once __DIR__ . '/class-my-apps.php';
require_once __DIR__ . '/default-apps.php';
require_once __DIR__ . '/class-launcher-widgets.php';

add_action( 'wp_ajax_my_apps_widget_copy', array( Launcher_Widgets::class, 'ajax_copy' ) );
add_action( 'wp_ajax_my_apps_widget_interact', array( Launcher_Widgets::class, 'ajax_interact' ) );
add_action( 'wp_ajax_my_apps_toggle_widget', array( Launcher_Widgets::class, 'ajax_toggle' ) );
add_action( 'wp_ajax_my_apps_widget_color', array( Launcher_Widgets::class, 'ajax_color' ) );
add_action( 'wp_ajax_my_apps_order_widgets', array( Launcher_Widgets::class, 'ajax_order' ) );

register_activation_hook( __FILE__, __NAMESPACE__ . '\seed_default_apps' );

new My_Apps();
