require 'sequel'
DB = Sequel.sqlite('alumnos.db')
DB.create_table? :students do
  primary_key :id
  String :matricula, null: false, unique: true
  String :nombre, null: false
  String :carrera, null: false
  Float :promedio, default: 0.0
end
class Student < Sequel::Model
  def to_json(*_args)
    { id: id, matricula: matricula, nombre: nombre, carrera: carrera, promedio: promedio }.to_json
  end
end
