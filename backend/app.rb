require 'sinatra'
require 'json'
require 'rack/cors'
require_relative 'database'
use Rack::Cors do
  allow do
    origins 'null'
    resource '*', headers: :any, methods: [:get, :post, :put, :delete, :options]
  end
end
set :port, 4567
set :bind, '127.0.0.1'
set :protection, except: :json_csrf
get '/students' do
  content_type :json
  Student.all.map(&:values).to_json
end
post '/students' do
  content_type :json
  data = JSON.parse(request.body.read)
  begin
    student = Student.create(matricula: data['matricula'], nombre: data['nombre'], carrera: data['carrera'], promedio: data['promedio'].to_f)
    status 201
    student.to_json
  rescue Sequel::UniqueConstraintViolation
    status 400
    { error: 'La matricula ya esta registrada' }.to_json
  end
end
put '/students/:id' do
  content_type :json
  student = Student[params[:id]]
  halt 404, { error: 'Alumno no encontrado' }.to_json unless student
  data = JSON.parse(request.body.read)
  student.update(matricula: data['matricula'] || student.matricula, nombre: data['nombre'] || student.nombre, carrera: data['carrera'] || student.carrera, promedio: data.key?('promedio') ? data['promedio'].to_f : student.promedio)
  student.to_json
end
delete '/students/:id' do
  student = Student[params[:id]]
  halt 404, { error: 'Alumno no encontrado' }.to_json unless student
  student.destroy
  status 204
end
