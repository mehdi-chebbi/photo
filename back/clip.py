from flask import Flask, request, jsonify
from flask_cors import CORS
import torch
from transformers import CLIPProcessor, CLIPModel
from PIL import Image
import os
import io
import base64
import numpy as np
from pathlib import Path
import json

app = Flask(__name__)
CORS(app)

# Global variables for model
model = None
processor = None
image_embeddings_cache = {}

def initialize_model():
    """Initialize CLIP model"""
    global model, processor
    print("Loading CLIP model...")
    model = CLIPModel.from_pretrained("openai/clip-vit-large-patch14")
    processor = CLIPProcessor.from_pretrained("openai/clip-vit-large-patch14")
    print("✓ CLIP Model loaded successfully")

def get_image_embedding(image_path):
    """Generate embedding for an image"""
    try:
        image = Image.open(image_path).convert('RGB')
        inputs = processor(images=image, return_tensors="pt")
        
        with torch.no_grad():
            image_features = model.get_image_features(**inputs)
            # Normalize
            image_features = image_features / image_features.norm(dim=-1, keepdim=True)
        
        return image_features.numpy().tolist()[0]
    except Exception as e:
        print(f"Error processing {image_path}: {e}")
        return None

def get_text_embedding(text):
    """Generate embedding for text query"""
    text_inputs = processor(text=[text], return_tensors="pt")
    
    with torch.no_grad():
        text_features = model.get_text_features(**text_inputs)
        # Normalize
        text_features = text_features / text_features.norm(dim=-1, keepdim=True)
    
    return text_features.numpy().tolist()[0]

def calculate_similarity(embedding1, embedding2):
    """Calculate cosine similarity between two embeddings"""
    emb1 = np.array(embedding1)
    emb2 = np.array(embedding2)
    return float(np.dot(emb1, emb2))

@app.route('/health', methods=['GET'])
def health():
    """Health check endpoint"""
    return jsonify({
        'status': 'ok',
        'model_loaded': model is not None
    })

@app.route('/embed-image', methods=['POST'])
def embed_image():
    """Generate embedding for a single image"""
    try:
        data = request.json
        image_path = data.get('image_path')
        
        if not image_path or not os.path.exists(image_path):
            return jsonify({'error': 'Invalid image path'}), 400
        
        embedding = get_image_embedding(image_path)
        
        if embedding is None:
            return jsonify({'error': 'Failed to generate embedding'}), 500
        
        return jsonify({
            'embedding': embedding,
            'dimension': len(embedding)
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/embed-images-batch', methods=['POST'])
def embed_images_batch():
    """Generate embeddings for multiple images"""
    try:
        data = request.json
        image_paths = data.get('image_paths', [])
        
        if not image_paths:
            return jsonify({'error': 'No image paths provided'}), 400
        
        embeddings = {}
        for img_path in image_paths:
            if os.path.exists(img_path):
                embedding = get_image_embedding(img_path)
                if embedding:
                    embeddings[img_path] = embedding
        
        return jsonify({
            'embeddings': embeddings,
            'total': len(embeddings)
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/search', methods=['POST'])
def search():
    """Search images using text query"""
    try:
        data = request.json
        query = data.get('query')
        image_embeddings = data.get('image_embeddings', {})
        top_k = data.get('top_k', 10)
        
        if not query:
            return jsonify({'error': 'Query text is required'}), 400
        
        if not image_embeddings:
            return jsonify({'error': 'No image embeddings provided'}), 400
        
        # Generate text embedding
        text_embedding = get_text_embedding(query)
        
        # Calculate similarities
        similarities = []
        for image_id, img_embedding in image_embeddings.items():
            similarity = calculate_similarity(text_embedding, img_embedding)
            similarities.append({
                'image_id': image_id,
                'similarity': similarity
            })
        
        # Sort by similarity
        similarities.sort(key=lambda x: x['similarity'], reverse=True)
        
        # Return top k results
        return jsonify({
            'query': query,
            'results': similarities[:top_k],
            'total_searched': len(similarities)
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/search-with-paths', methods=['POST'])
def search_with_paths():
    """Search images directly with file paths (no pre-computed embeddings)"""
    try:
        data = request.json
        query = data.get('query')
        image_paths = data.get('image_paths', {})  # Dict: {image_id: path}
        top_k = data.get('top_k', 10)
        
        if not query:
            return jsonify({'error': 'Query text is required'}), 400
        
        if not image_paths:
            return jsonify({'error': 'No image paths provided'}), 400
        
        # Generate text embedding
        text_embedding = get_text_embedding(query)
        
        # Generate image embeddings and calculate similarities
        similarities = []
        for image_id, img_path in image_paths.items():
            if os.path.exists(img_path):
                img_embedding = get_image_embedding(img_path)
                if img_embedding:
                    similarity = calculate_similarity(text_embedding, img_embedding)
                    similarities.append({
                        'image_id': image_id,
                        'similarity': similarity
                    })
        
        # Sort by similarity
        similarities.sort(key=lambda x: x['similarity'], reverse=True)
        
        return jsonify({
            'query': query,
            'results': similarities[:top_k],
            'total_searched': len(similarities)
        })
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    initialize_model()
    # Run on port 5000 by default
    app.run(host='0.0.0.0', port=5555, debug=False)
