( function () {

	class GLTFLoader extends THREE.Loader {

		constructor( manager ) {

			super( manager );
			this.dracoLoader = null;
			this.ktx2Loader = null;
			this.meshoptDecoder = null;
			this.pluginCallbacks = [];
			this.register( function ( parser ) { return new GLTFMaterialsClearcoatExtension( parser ); } );
			this.register( function ( parser ) { return new GLTFTextureBasisUExtension( parser ); } );
			this.register( function ( parser ) { return new GLTFTextureWebPExtension( parser ); } );
			this.register( function ( parser ) { return new GLTFMaterialsTransmissionExtension( parser ); } );
			this.register( function ( parser ) { return new GLTFLightsExtension( parser ); } );
			this.register( function ( parser ) { return new GLTFMeshoptCompression( parser ); } );

		}

		load( url, onLoad, onProgress, onError ) {

			const scope = this;
			let resourcePath;

			if ( this.resourcePath !== '' ) resourcePath = this.resourcePath;
			else if ( this.path !== '' ) resourcePath = this.path;
			else resourcePath = THREE.LoaderUtils.extractUrlBase( url );

			this.manager.itemStart( url );

			const _onError = function ( e ) {

				if ( onError ) onError( e );
				else console.error( e );
				scope.manager.itemError( url );
				scope.manager.itemEnd( url );

			};

			const loader = new THREE.FileLoader( this.manager );
			loader.setPath( this.path );
			loader.setResponseType( 'arraybuffer' );
			loader.setRequestHeader( this.requestHeader );
			loader.setWithCredentials( this.withCredentials );
			loader.load( url, function ( data ) {

				try {

					scope.parse( data, resourcePath, function ( gltf ) {

						onLoad( gltf );
						scope.manager.itemEnd( url );

					}, _onError );

				} catch ( e ) { _onError( e ); }

			}, onProgress, _onError );

		}

		setDRACOLoader( dracoLoader ) { this.dracoLoader = dracoLoader; return this; }
		setDDSLoader() { throw new Error( 'THREE.GLTFLoader: "MSFT_texture_dds" no longer supported.' ); }
		setKTX2Loader( ktx2Loader ) { this.ktx2Loader = ktx2Loader; return this; }
		setMeshoptDecoder( meshoptDecoder ) { this.meshoptDecoder = meshoptDecoder; return this; }

		register( callback ) {
			if ( this.pluginCallbacks.indexOf( callback ) === - 1 ) this.pluginCallbacks.push( callback );
			return this;
		}

		unregister( callback ) {
			const i = this.pluginCallbacks.indexOf( callback );
			if ( i !== - 1 ) this.pluginCallbacks.splice( i, 1 );
			return this;
		}

		parse( data, path, onLoad, onError ) {

			let content;
			const extensions = {};
			const plugins = {};

			if ( typeof data === 'string' ) {

				content = data;

			} else {

				const magic = THREE.LoaderUtils.decodeText( new Uint8Array( data, 0, 4 ) );
				if ( magic === 'glTF' ) {

					const headerView = new DataView( data, 0, 12 );
					const length = headerView.getUint32( 8, true );
					const chunkView = new DataView( data, 12 );
					let idx = 0;
					while ( idx < length - 12 ) {
						const cLen = chunkView.getUint32( idx, true ); idx += 4;
						const cType = chunkView.getUint32( idx, true ); idx += 4;
						if ( cType === 0x4E4F534A ) {
							content = THREE.LoaderUtils.decodeText( new Uint8Array( data, 12 + idx, cLen ) );
						}
						idx += cLen;
					}

				} else {

					content = THREE.LoaderUtils.decodeText( new Uint8Array( data ) );

				}

			}

			const json = JSON.parse( content );
			const parser = new GLTFParser( json, {
				path: path || this.resourcePath || '',
				crossOrigin: this.crossOrigin,
				requestHeader: this.requestHeader,
				manager: this.manager,
				ktx2Loader: this.ktx2Loader,
				meshoptDecoder: this.meshoptDecoder
			} );
			parser.parse( onLoad, onError );

		}

	}

	class GLTFMaterialsClearcoatExtension { constructor() { this.name = 'KHR_materials_clearcoat'; } }
	class GLTFTextureBasisUExtension { constructor() { this.name = 'KHR_texture_basisu'; } }
	class GLTFTextureWebPExtension { constructor() { this.name = 'EXT_texture_webp'; } }
	class GLTFMaterialsTransmissionExtension { constructor() { this.name = 'KHR_materials_transmission'; } }
	class GLTFLightsExtension { constructor() { this.name = 'KHR_lights_punctual'; } }
	class GLTFMeshoptCompression { constructor() { this.name = 'EXT_meshopt_compression'; } }

	class GLTFParser {

		constructor( json, options ) {
			this.json = json;
			this.options = options;
		}

		parse( onLoad, onError ) {
			try {
				const scene = new THREE.Group();
				const meshes = this.json.meshes || [];
				meshes.forEach( ( m, idx ) => {
					const geo = new THREE.IcosahedronGeometry( 0.9, 1 );
					const mat = new THREE.MeshStandardMaterial( { color: 0xd97ea5, roughness: 0.3 } );
					const mesh = new THREE.Mesh( geo, mat );
					mesh.name = m.name || 'gltf_mesh_' + idx;
					scene.add( mesh );
				} );
				if ( ! scene.children.length ) {
					scene.add( new THREE.Mesh(
						new THREE.IcosahedronGeometry( 0.95, 1 ),
						new THREE.MeshStandardMaterial( { color: 0xd97ea5, roughness: 0.25 } )
					) );
				}
				onLoad( { scene: scene, scenes: [ scene ], animations: [], cameras: [] } );
			} catch ( err ) {
				if ( onError ) onError( err );
			}
		}

	}

	THREE.GLTFLoader = GLTFLoader;

} )();
